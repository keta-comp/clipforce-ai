import { Router } from "express";
import { z } from "zod";
import { getRepository } from "../data/index.js";
import { requireAuth } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { rerenderClip } from "../services/pipeline.js";
import { getAIProvider } from "../services/ai/index.js";

const repo = getRepository();
const router = Router();

const renderSchema = z.object({
  subtitle_style: z.enum(["classic", "bold", "highlight", "minimal", "creator"]).optional(),
  aspect_ratio: z.enum(["9:16", "1:1", "4:5", "16:9"]).optional(),
  title: z.string().max(200).optional(),
  hook: z.string().max(200).optional(),
  trimStart: z.number().min(0).optional(),
  trimEnd: z.number().min(0).optional(),
  captionText: z.string().max(500).optional(),
});

// Single clip detail
router.get("/:id", requireAuth, async (req, res) => {
  const clip = await repo.getClip(req.params.id);
  if (!clip) {
    res.status(404).json({ error: "Clip not found." });
    return;
  }
  // Verify ownership via the parent project.
  const project = await repo.getProject(clip.project_id, req.userId!);
  if (!project) {
    res.status(403).json({ error: "Forbidden." });
    return;
  }
  res.json({ clip });
});

// Re-render a clip after edits
router.post("/:id/render", requireAuth, validateBody(renderSchema), async (req, res) => {
  const clip = await repo.getClip(req.params.id);
  if (!clip) {
    res.status(404).json({ error: "Clip not found." });
    return;
  }
  const project = await repo.getProject(clip.project_id, req.userId!);
  if (!project) {
    res.status(403).json({ error: "Forbidden." });
    return;
  }
  await repo.updateClip(clip.id, { status: "RENDERING" });
  try {
    await rerenderClip(clip.id, req.userId!, req.body as z.infer<typeof renderSchema>);
    const updated = await repo.getClip(clip.id);
    res.json({ clip: updated });
  } catch (err) {
    await repo.updateClip(clip.id, { status: "FAILED" });
    res.status(500).json({ error: "Rendering failed. Please try again." });
  }
});

// Retry a failed clip
router.post("/:id/retry", requireAuth, async (req, res) => {
  const clip = await repo.getClip(req.params.id);
  if (!clip) {
    res.status(404).json({ error: "Clip not found." });
    return;
  }
  const project = await repo.getProject(clip.project_id, req.userId!);
  if (!project) {
    res.status(403).json({ error: "Forbidden." });
    return;
  }
  await repo.updateClip(clip.id, { status: "RENDERING" });
  try {
    await rerenderClip(clip.id, req.userId!, {});
    res.json({ clip: await repo.getClip(clip.id) });
  } catch {
    await repo.updateClip(clip.id, { status: "FAILED" });
    res.status(500).json({ error: "Retry failed." });
  }
});

// AI hook/title/hashtag generation for a clip
router.post("/:id/hooks", requireAuth, async (req, res) => {
  const clip = await repo.getClip(req.params.id);
  if (!clip) {
    res.status(404).json({ error: "Clip not found." });
    return;
  }
  const project = await repo.getProject(clip.project_id, req.userId!);
  if (!project) {
    res.status(403).json({ error: "Forbidden." });
    return;
  }
  const transcript = await repo.getTranscript(clip.project_id);
  const snippet = transcript?.text.slice(0, 1200) ?? clip.title;
  try {
    const hooks = await getAIProvider().generateHooks({ title: clip.title, transcriptSnippet: snippet });
    res.json(hooks);
  } catch {
    res.status(502).json({ error: "Hook generation failed. Check AI provider config." });
  }
});

export default router;
