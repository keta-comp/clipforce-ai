import { Router } from "express";
import { randomUUID } from "crypto";
import multer from "multer";
import { z } from "zod";
import { getRepository } from "../data/index.js";
import { env } from "../config/env.js";
import { requireAuth } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { isValidYouTubeUrl } from "../lib/youtube.js";
import { planLimits } from "../lib/plan.js";
import { enqueueAnalysis, enqueueGeneration } from "../services/pipeline.js";
import { BUCKETS } from "../services/storage/index.js";
import type { JobType, PipelineStep, ProjectStatus } from "../types/index.js";

const repo = getRepository();
const router = Router();

const STEP_LABELS: Record<JobType, string> = {
  FETCHING: "Source",
  TRANSCRIBING: "Transcript",
  ANALYZING: "AI Analysis",
  SELECTING_MOMENTS: "Best Moments",
  GENERATING_CLIPS: "Generate Clips",
  GENERATING_SUBTITLES: "Add Subtitles",
  RENDERING: "Render",
};

const STEP_ORDER: JobType[] = [
  "FETCHING",
  "TRANSCRIBING",
  "ANALYZING",
  "SELECTING_MOMENTS",
  "GENERATING_CLIPS",
  "GENERATING_SUBTITLES",
  "RENDERING",
];

function monthKey(): string {
  const d = new Date();
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

/** Build the processing-step view consumed by the project processing UI. */
async function buildStatus(projectId: string, userId: string) {
  const project = await repo.getProject(projectId, userId);
  if (!project) return null;
  const jobs = await repo.listJobs(projectId);
  const byType = new Map<JobType, { status: string; progress: number }>();
  for (const j of jobs) byType.set(j.type, { status: j.status, progress: j.progress });

  const steps: PipelineStep[] = STEP_ORDER.map((type) => {
    const job = byType.get(type);
    let status: PipelineStep["status"] = "waiting";
    let progress = 0;
    if (job) {
      if (job.status === "completed") status = "complete";
      else if (job.status === "running") status = "processing";
      else if (job.status === "failed") status = "failed";
      progress = job.progress;
    } else if (isBeforeActive(type, project.status)) {
      status = "complete";
    }
    return { type, label: STEP_LABELS[type], status, progress };
  });

  const moments = await repo.getMoments(projectId);
  return {
    project,
    steps,
    estimatedClips: Math.max(project.status === "CREATED" ? 0 : moments.length, moments.length),
    momentsFound: moments.length,
  };
}

function isBeforeActive(type: JobType, status: ProjectStatus): boolean {
  const idx = STEP_ORDER.indexOf(type);
  const activeIdx = STEP_ORDER.indexOf(status as JobType);
  return activeIdx >= 0 && idx < activeIdx;
}

const createSchema = z.object({
  source_url: z.string().url().optional(),
  source_type: z.enum(["youtube", "upload"]),
  title: z.string().max(200).optional(),
  count: z.number().int().min(1).max(15).optional(),
});

// ---- Create from URL ----
router.post("/", requireAuth, validateBody(createSchema), async (req, res) => {
  const { source_url, source_type, title, count } = req.body as z.infer<typeof createSchema>;
  const userId = req.userId!;

  if (source_type === "youtube") {
    if (!source_url || !isValidYouTubeUrl(source_url)) {
      res.status(422).json({ error: "Please provide a valid YouTube URL." });
      return;
    }
  }

  // Quota check
  const profile = await repo.getProfileById(userId);
  const limits = planLimits(profile?.plan ?? "free");
  const usage = await repo.getUsage(userId, monthKey());
  if (usage.videos_processed >= limits.projectsPerMonth) {
    res.status(403).json({
      error: `You've reached your plan limit (${limits.projectsPerMonth} projects/month). Upgrade to process more.`,
    });
    return;
  }

  const project = await repo.createProject({
    id: randomUUID(),
    user_id: userId,
    title: title || "Untitled Project",
    source_url: source_url ?? null,
    source_type,
    source_duration: null,
    status: "CREATED",
    error_message: null,
  });

  enqueueAnalysis({ projectId: project.id, userId, count: count ?? 5 });
  res.status(201).json({ project });
});

// ---- Create from uploaded file ----
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024 * 1024 } });
router.post("/upload", requireAuth, upload.single("video"), async (req, res) => {
  const userId = req.userId!;
  if (!req.file) {
    res.status(422).json({ error: "No video file provided." });
    return;
  }
  const profile = await repo.getProfileById(userId);
  const limits = planLimits(profile?.plan ?? "free");
  const usage = await repo.getUsage(userId, monthKey());
  if (usage.videos_processed >= limits.projectsPerMonth) {
    res.status(403).json({ error: "Monthly project limit reached." });
    return;
  }

  // Persist the uploaded source to storage (mock) for later rendering.
  const key = `${userId}/uploads/${randomUUID()}-${req.file.originalname}`;
  const tmpPath = `${env.TEMP_DIR}/${randomUUID()}-${req.file.originalname}`;
  const { writeFileSync } = await import("fs");
  writeFileSync(tmpPath, req.file.buffer);
  const storage = (await import("../services/storage/index.js")).getStorageProvider();
  await storage.upload({ localPath: tmpPath, bucket: BUCKETS.SOURCE, key, contentType: req.file.mimetype });

  const project = await repo.createProject({
    id: randomUUID(),
    user_id: userId,
    title: req.body.title || req.file.originalname,
    source_url: storage.getUrl(BUCKETS.SOURCE, key),
    source_type: "upload",
    source_duration: req.body.duration ? Number(req.body.duration) : null,
    status: "CREATED",
    error_message: null,
  });

  enqueueAnalysis({ projectId: project.id, userId, count: Number(req.body.count) || 5 });
  res.status(201).json({ project });
});

// ---- List ----
router.get("/", requireAuth, async (req, res) => {
  const projects = await repo.listProjects(req.userId!);
  res.json({ projects });
});

// ---- Single ----
router.get("/:id", requireAuth, async (req, res) => {
  const project = await repo.getProject(req.params.id, req.userId!);
  if (!project) {
    res.status(404).json({ error: "Project not found." });
    return;
  }
  res.json({ project });
});

// ---- Status / pipeline steps ----
router.get("/:id/status", requireAuth, async (req, res) => {
  const status = await buildStatus(req.params.id, req.userId!);
  if (!status) {
    res.status(404).json({ error: "Project not found." });
    return;
  }
  res.json(status);
});

// ---- Moments ----
router.get("/:id/moments", requireAuth, async (req, res) => {
  const moments = (await repo.getMoments(req.params.id)).sort((a, b) => b.score - a.score);
  res.json({ moments });
});

// ---- Clips for a project ----
router.get("/:id/clips", requireAuth, async (req, res) => {
  const project = await repo.getProject(req.params.id, req.userId!);
  if (!project) {
    res.status(404).json({ error: "Project not found." });
    return;
  }
  const clips = await repo.listClips(req.params.id);
  res.json({ clips });
});

router.post(
  "/:id/moments/select",
  requireAuth,
  validateBody(z.object({ ids: z.array(z.string()).min(1) })),
  async (req, res) => {
    const { ids } = req.body as { ids: string[] };
    await repo.updateMomentSelection(req.params.id, ids, true);
    res.json({ ok: true });
  },
);

// ---- Generate selected Shorts ----
router.post("/:id/generate", requireAuth, async (req, res) => {
  const project = await repo.getProject(req.params.id, req.userId!);
  if (!project) {
    res.status(404).json({ error: "Project not found." });
    return;
  }
  if (project.status === "CREATED" || project.status === "FETCHING" || project.status === "TRANSCRIBING" || project.status === "ANALYZING") {
    res.status(409).json({ error: "Project is still analyzing. Please wait." });
    return;
  }
  enqueueGeneration({ projectId: project.id, userId: req.userId! });
  res.status(202).json({ message: "Generation started." });
});

// ---- Retry ----
router.post("/:id/retry", requireAuth, async (req, res) => {
  const project = await repo.getProject(req.params.id, req.userId!);
  if (!project) {
    res.status(404).json({ error: "Project not found." });
    return;
  }
  const moments = await repo.getMoments(req.params.id);
  if (moments.length === 0) {
    await repo.updateProject(project.id, req.userId!, { status: "CREATED", error_message: null });
    enqueueAnalysis({ projectId: project.id, userId: req.userId!, count: 5 });
  } else {
    await repo.updateProject(project.id, req.userId!, { status: "SELECTING_MOMENTS", error_message: null });
    enqueueGeneration({ projectId: project.id, userId: req.userId! });
  }
  res.status(202).json({ message: "Retry started." });
});

// ---- Delete ----
router.delete("/:id", requireAuth, async (req, res) => {
  await repo.deleteProject(req.params.id, req.userId!);
  res.json({ ok: true });
});

export default router;
