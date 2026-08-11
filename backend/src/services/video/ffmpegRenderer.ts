import { execFile } from "child_process";
import { promisify } from "util";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "fs";
import { join } from "path";
import { env } from "../../config/env.js";
import type { AspectRatio, SubtitleStyle, TranscriptSegment } from "../../types/index.js";
import { writeGradientPng } from "./png.js";

const exec = promisify(execFile);

export interface RenderOptions {
  sourcePath?: string; // real source video (optional in mock mode)
  outputDir: string;
  baseName: string; // e.g. clip id
  start: number; // seconds
  end: number; // seconds
  style: SubtitleStyle;
  aspectRatio: AspectRatio;
  watermark: boolean;
  title: string;
  subtitleText: string;
  subtitleSegments?: TranscriptSegment[];
  /** When provided, overrides the burned-in caption with user-edited text. */
  captionText?: string;
}

export interface RenderResult {
  videoPath: string;
  thumbnailPath: string;
  duration: number;
  /** true when the output is a placeholder (no ffmpeg / no source available). */
  mock: boolean;
  ext: string;
}

const DIMENSIONS: Record<AspectRatio, { w: number; h: number }> = {
  "9:16": { w: 1080, h: 1920 },
  "1:1": { w: 1080, h: 1080 },
  "4:5": { w: 1080, h: 1350 },
  "16:9": { w: 1920, h: 1080 },
};

const STYLE_PRESETS: Record<SubtitleStyle, { fontsize: number; color: string; bold: number; outline: number }> = {
  classic: { fontsize: 64, color: "white", bold: 0, outline: 3 },
  bold: { fontsize: 84, color: "white", bold: 1, outline: 4 },
  highlight: { fontsize: 72, color: "white", bold: 1, outline: 4 },
  minimal: { fontsize: 56, color: "white", bold: 0, outline: 2 },
  creator: { fontsize: 76, color: "white", bold: 1, outline: 5 },
};

let ffmpegChecked: boolean | null = null;
async function hasFfmpeg(): Promise<boolean> {
  if (ffmpegChecked !== null) return ffmpegChecked;
  try {
    await exec(env.FFMPEG_PATH, ["-version"]);
    ffmpegChecked = true;
  } catch {
    ffmpegChecked = false;
  }
  return ffmpegChecked;
}

function srtFromSegments(segments: TranscriptSegment[]): string {
  return segments
    .map((s, i) => {
      const fmt = (t: number) => {
        const ms = Math.floor((t % 1) * 1000);
        const sec = Math.floor(t) % 60;
        const min = Math.floor(t / 60) % 60;
        const hr = Math.floor(t / 3600);
        return `${String(hr).padStart(2, "0")}:${String(min).padStart(2, "0")}:${String(sec).padStart(2, "0")},${String(ms).padStart(3, "0")}`;
      };
      return `${i + 1}\n${fmt(s.start)} --> ${fmt(s.end)}\n${s.text}\n`;
    })
    .join("\n");
}

/**
 * Render a vertical Short. Real path uses ffmpeg to trim/scale/crop/burn
 * subtitles/apply watermark. When ffmpeg or a source file is unavailable it
 * produces an honest placeholder (a gradient poster) and flags `mock: true`.
 */
export async function renderClip(opts: RenderOptions): Promise<RenderResult> {
  const { w, h } = DIMENSIONS[opts.aspectRatio] ?? DIMENSIONS["9:16"];
  mkdirSync(opts.outputDir, { recursive: true });
  const duration = Math.max(1, Math.round(opts.end - opts.start));
  const videoPath = join(opts.outputDir, `${opts.baseName}.mp4`);
  const thumbPath = join(opts.outputDir, `${opts.baseName}.png`);
  const preset = STYLE_PRESETS[opts.style] ?? STYLE_PRESETS.classic;

  const ffmpeg = await hasFfmpeg();

  if (ffmpeg && opts.sourcePath && existsSync(opts.sourcePath)) {
    // ---- Real render from source video ----
    const filters: string[] = [];
    filters.push(`[0:v]trim=start=${opts.start}:duration=${duration},setpts=PTS-STARTPTS[v0]`);
    filters.push(`[v0]scale=${w}:${h}:force_original_aspect_ratio=increase,crop=${w}:${h}[v]`);

    let last = "v";
    // Watermark (free plan)
    if (opts.watermark) {
      filters.push(`[${last}]drawtext=text='ClipForge AI':fontcolor=white@0.7:fontsize=42:x=w-tw-48:y=h-th-48[wm]`);
      last = "wm";
    }

    // Subtitles (use edited caption text when provided)
    const srtPath = join(opts.outputDir, `${opts.baseName}.srt`);
    const caption = opts.captionText?.trim();
    const srt = caption
      ? `1\n00:00:00,000 --> 00:00:30,000\n${caption}\n`
      : srtFromSegments(opts.subtitleSegments ?? []);
    writeFileSync(srtPath, srt);
    const safePath = srtPath.replace(/\\/g, "/").replace(/'/g, "'\\''");
    const force = `FontSize=${preset.fontsize},Bold=${preset.bold},Outline=${preset.outline},PrimaryColour=&HFFFFFF,OutlineColour=&H000000,Alignment=2,MarginV=60`;
    filters.push(`[${last}]subtitles='${safePath}':force_style='${force}'[vout]`);
    last = "vout";

    const filterComplex = filters.join(";");

    const args = [
      "-ss", String(opts.start),
      "-i", opts.sourcePath,
      "-filter_complex", filterComplex,
      "-map", "[vout]",
      "-c:v", "libx264",
      "-preset", "veryfast",
      "-crf", "23",
      "-c:a", "aac",
      "-b:a", "128k",
      "-af", "anullnorm",
      "-movflags", "+faststart",
      "-y", videoPath,
    ];

    try {
      await exec(env.FFMPEG_PATH, args, { timeout: 300000 });
      await exec(env.FFMPEG_PATH, [
        "-ss", String(opts.start + duration / 2),
        "-i", opts.sourcePath,
        "-vf", `scale=${w}:${h}:force_original_aspect_ratio=increase,crop=${w}:${h}`,
        "-vframes", "1", "-y", thumbPath,
      ], { timeout: 60000 });
      return { videoPath, thumbnailPath: existsSync(thumbPath) ? thumbPath : videoPath, duration, mock: false, ext: "mp4" };
    } catch {
      // fall through to placeholder
    }
  }

  // ---- Placeholder render (mock / no ffmpeg / no source) ----
  // A gradient poster stands in for the encoded clip. The client overlays the
  // real caption text; this is clearly NOT a real render (see README).
  writeGradientPng(thumbPath, w, h);
  const posterVideoPath = join(opts.outputDir, `${opts.baseName}.png`);
  writeGradientPng(posterVideoPath, w, h);

  // Best-effort: if ffmpeg exists but no source, generate a synthetic clip.
  if (ffmpeg) {
    try {
      const caption = opts.captionText?.trim() || opts.title;
      const synth = [
        "-f", "lavfi", "-i", `color=c=0x1a1030:s=${w}x${h}:r=30:d=${duration}`,
        "-vf", `drawtext=text='${escapeText(caption)}':fontcolor=white:fontsize=${preset.fontsize}:x=(w-text_w)/2:y=h*0.45`,
        "-c:v", "libx264", "-preset", "veryfast", "-pix_fmt", "yuv420p", "-y", videoPath,
      ];
      await exec(env.FFMPEG_PATH, synth, { timeout: 120000 });
      return { videoPath, thumbnailPath: thumbPath, duration, mock: true, ext: "mp4" };
    } catch {
      // keep placeholder
    }
  }

  return { videoPath: posterVideoPath, thumbnailPath: thumbPath, duration, mock: true, ext: "png" };
}

function escapeText(s: string): string {
  return s.replace(/'/g, "\\'").replace(/:/g, "\\:").slice(0, 60);
}

/** Clean temporary render artifacts (kept for inspection in dev). */
export function cleanupTemp(dir: string): void {
  if (env.TEMP_DIR && dir.startsWith(env.TEMP_DIR)) {
    rmSync(dir, { recursive: true, force: true });
  }
}

export { srtFromSegments };
