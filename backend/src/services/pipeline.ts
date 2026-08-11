import { getRepository } from "../data/index.js";
import { env } from "../config/env.js";
import { getAIProvider } from "./ai/index.js";
import { getTranscriptionProvider } from "./transcription/index.js";
import { getStorageProvider, BUCKETS } from "./storage/index.js";
import { renderClip } from "./video/ffmpegRenderer.js";
import { jobManager } from "./jobs/jobManager.js";
import { SAMPLE_VIDEO_META } from "../mock/sampleData.js";
import type { Clip, Moment } from "../types/index.js";

const repo = getRepository();

export interface AnalyzeParams {
  projectId: string;
  userId: string;
  count: number;
}

export interface GenerateParams {
  projectId: string;
  userId: string;
}

/**
 * Stage 1: fetch source -> transcribe -> AI analyze -> select moments.
 * Runs asynchronously; the client polls project status / jobs.
 */
export function enqueueAnalysis(params: AnalyzeParams): void {
  void runAnalysis(params).catch((err) => {
    console.error("Analysis pipeline failed:", err);
    void jobManager.failProject(params.projectId, params.userId, friendlyError(err));
  });
}

async function runAnalysis({ projectId, userId, count }: AnalyzeParams): Promise<void> {
  const ai = getAIProvider();
  const transcription = getTranscriptionProvider();

  // 01 FETCHING
  const fetchJob = await jobManager.beginStep(projectId, userId, "FETCHING");
  await jobManager.progress(fetchJob, 40);
  await jobManager.sleep(700);
  const project = await repo.getProject(projectId, userId);
  if (!project) throw new Error("Project not found");
  await repo.updateProject(projectId, userId, {
    source_duration: project.source_duration ?? SAMPLE_VIDEO_META.duration,
    title: project.title || SAMPLE_VIDEO_META.title,
  });
  await jobManager.progress(fetchJob, 100);
  await jobManager.completeStep(fetchJob);

  // 02 TRANSCRIBING
  const transJob = await jobManager.beginStep(projectId, userId, "TRANSCRIBING");
  await jobManager.progress(transJob, 30);
  const transcriptResult = await transcription.transcribe({ url: project.source_url ?? undefined });
  await repo.saveTranscript({
    project_id: projectId,
    language: transcriptResult.language,
    text: transcriptResult.text,
    segments: transcriptResult.segments,
  });
  await jobManager.progress(transJob, 100);
  await jobManager.completeStep(transJob);

  // 03 ANALYZING
  const analyzeJob = await jobManager.beginStep(projectId, userId, "ANALYZING");
  await jobManager.progress(analyzeJob, 40);
  const analysis = await ai.analyzeMoments(transcriptResult.text, {
    count,
    language: transcriptResult.language,
  });
  await jobManager.progress(analyzeJob, 100);
  await jobManager.completeStep(analyzeJob);

  // 04 SELECTING_MOMENTS
  const selectJob = await jobManager.beginStep(projectId, userId, "SELECTING_MOMENTS");
  const moments = await repo.saveMoments(
    projectId,
    analysis.moments.map((m) => ({
      start_time: m.start,
      end_time: m.end,
      score: m.score,
      reason: m.reason,
      hook: m.hook,
      title: m.title,
      category: m.category,
    })),
  );
  // Pre-select the top `count` so generation can proceed immediately.
  const top = moments
    .slice()
    .sort((a, b) => b.score - a.score)
    .slice(0, count)
    .map((m) => m.id);
  await repo.updateMomentSelection(projectId, top, true);
  await jobManager.progress(selectJob, 100);
  await jobManager.completeStep(selectJob);
}

/**
 * Stage 2: render selected moments into vertical Shorts.
 */
export function enqueueGeneration(params: GenerateParams): void {
  void runGeneration(params).catch((err) => {
    console.error("Generation pipeline failed:", err);
    void jobManager.failProject(params.projectId, params.userId, friendlyError(err));
  });
}

async function runGeneration({ projectId, userId }: GenerateParams): Promise<void> {
  const storage = getStorageProvider();
  const project = await repo.getProject(projectId, userId);
  if (!project) throw new Error("Project not found");
  const profile = await repo.getProfileById(userId);
  const watermark = (profile?.plan ?? "free") === "free";

  const selected = (await repo.getMoments(projectId)).filter((m) => m.selected);
  if (selected.length === 0) throw new Error("No moments selected for generation.");

  // GENERATING_CLIPS — create clip rows
  const clipJob = await jobManager.beginStep(projectId, userId, "GENERATING_CLIPS");
  const clips: Clip[] = [];
  for (const m of selected) {
    clips.push(
      await repo.createClip({
        project_id: projectId,
        moment_id: m.id,
        title: m.title,
        subtitle_style: "creator",
        aspect_ratio: "9:16",
        watermark,
        mock: false,
        hook: m.hook,
      }),
    );
  }
  await jobManager.progress(clipJob, 100);
  await jobManager.completeStep(clipJob);

  // GENERATING_SUBTITLES
  const subJob = await jobManager.beginStep(projectId, userId, "GENERATING_SUBTITLES");
  const transcript = await repo.getTranscript(projectId);
  await jobManager.progress(subJob, 100);
  await jobManager.completeStep(subJob);

  // RENDERING — render each clip
  const renderJob = await jobManager.beginStep(projectId, userId, "RENDERING");
  const total = clips.length;
  let done = 0;
  let anyFailed = false;

  for (const clip of clips) {
    const moment = selected.find((m) => m.id === clip.moment_id)!;
    try {
      const segmentText = clipSubtitleForMoment(transcript?.segments ?? [], moment);
      const outDir = env.TEMP_DIR || "./tmp";
      const result = await renderClip({
        outputDir: outDir,
        baseName: clip.id,
        start: moment.start_time,
        end: moment.end_time,
        style: clip.subtitle_style,
        aspectRatio: clip.aspect_ratio,
        watermark: clip.watermark,
        title: clip.title,
        subtitleText: segmentText,
        subtitleSegments: transcript?.segments.filter(
          (s) => s.start >= moment.start_time && s.end <= moment.end_time,
        ),
      });

      const videoKey = `${userId}/${projectId}/${clip.id}.${result.ext}`;
      const thumbKey = `${userId}/${projectId}/${clip.id}.png`;
      await storage.upload({ localPath: result.videoPath, bucket: BUCKETS.CLIPS, key: videoKey, contentType: result.ext === "mp4" ? "video/mp4" : "image/png" });
      await storage.upload({ localPath: result.thumbnailPath, bucket: BUCKETS.THUMBS, key: thumbKey, contentType: "image/png" });

      await repo.updateClip(clip.id, {
        video_url: storage.getUrl(BUCKETS.CLIPS, videoKey),
        thumbnail_url: storage.getUrl(BUCKETS.THUMBS, thumbKey),
        duration: result.duration,
        status: "READY",
        mock: result.mock,
      });
    } catch (err) {
      anyFailed = true;
      await repo.updateClip(clip.id, { status: "FAILED" });
      console.error(`Clip ${clip.id} render failed:`, err);
    }
    done++;
    await jobManager.progress(renderJob, Math.round((done / total) * 100));
  }
  await jobManager.completeStep(renderJob);

  // Finalize
  if (anyFailed && done === 0) {
    await jobManager.failProject(projectId, userId, "Rendering failed for all clips.");
  } else {
    await repo.updateProject(projectId, userId, { status: "COMPLETED", error_message: null });
    await repo.incrementUsage(userId, monthKey(), {
      videos_processed: 1,
      clips_generated: done,
      minutes_processed: Math.round((project.source_duration ?? 0) / 60),
    });
  }
}

function clipSubtitleForMoment(
  segments: { start: number; end: number; text: string }[],
  moment: Moment,
): string {
  return segments
    .filter((s) => s.start >= moment.start_time && s.end <= moment.end_time)
    .map((s) => s.text)
    .join(" ")
    .slice(0, 200);
}

function monthKey(): string {
  const d = new Date();
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

/** Re-render a single clip after an edit (style / trim / title changes). */
export async function rerenderClip(
  clipId: string,
  userId: string,
  overrides: {
    subtitle_style?: Clip["subtitle_style"];
    aspect_ratio?: Clip["aspect_ratio"];
    title?: string;
    hook?: string;
    trimStart?: number;
    trimEnd?: number;
    captionText?: string;
  },
): Promise<void> {
  const storage = getStorageProvider();
  const clip = await repo.getClip(clipId);
  if (!clip) throw new Error("Clip not found");
  const project = await repo.getProject(clip.project_id, userId);
  if (!project) throw new Error("Project not found");
  const moment = (await repo.getMoments(clip.project_id)).find((m) => m.id === clip.moment_id);
  if (!moment) throw new Error("Moment not found");
  const transcript = await repo.getTranscript(clip.project_id);

  const style = overrides.subtitle_style ?? clip.subtitle_style;
  const ratio = overrides.aspect_ratio ?? clip.aspect_ratio;
  const title = overrides.title ?? clip.title;
  const start = overrides.trimStart ?? moment.start_time;
  const end = overrides.trimEnd ?? moment.end_time;

  const segmentText = transcript?.segments
    .filter((s) => s.start >= start && s.end <= end)
    .map((s) => s.text)
    .join(" ")
    .slice(0, 200) ?? "";

  const result = await renderClip({
    outputDir: env.TEMP_DIR || "./tmp",
    baseName: clip.id,
    start,
    end,
    style,
    aspectRatio: ratio,
    watermark: clip.watermark,
    title,
    subtitleText: segmentText,
    captionText: overrides.captionText,
    subtitleSegments: transcript?.segments.filter((s) => s.start >= start && s.end <= end),
  });

  const videoKey = `${userId}/${clip.project_id}/${clip.id}.${result.ext}`;
  const thumbKey = `${userId}/${clip.project_id}/${clip.id}.png`;
  await storage.upload({ localPath: result.videoPath, bucket: BUCKETS.CLIPS, key: videoKey, contentType: result.ext === "mp4" ? "video/mp4" : "image/png" });
  await storage.upload({ localPath: result.thumbnailPath, bucket: BUCKETS.THUMBS, key: thumbKey, contentType: "image/png" });

  await repo.updateClip(clip.id, {
    subtitle_style: style,
    aspect_ratio: ratio,
    title,
    hook: overrides.hook ?? clip.hook,
    video_url: storage.getUrl(BUCKETS.CLIPS, videoKey),
    thumbnail_url: storage.getUrl(BUCKETS.THUMBS, thumbKey),
    duration: result.duration,
    mock: result.mock,
    status: "READY",
  });
}

export function friendlyError(err: unknown): string {
  if (err instanceof Error) return err.message;
  return "Something went wrong while processing this video. Please try again.";
}
