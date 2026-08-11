export type Plan = "free" | "pro" | "creator";
export type SourceType = "youtube" | "upload";
export type ProjectStatus =
  | "CREATED"
  | "FETCHING"
  | "TRANSCRIBING"
  | "ANALYZING"
  | "SELECTING_MOMENTS"
  | "GENERATING_CLIPS"
  | "GENERATING_SUBTITLES"
  | "RENDERING"
  | "COMPLETED"
  | "FAILED";

export type ClipStatus = "PENDING" | "RENDERING" | "READY" | "FAILED";
export type SubtitleStyle = "classic" | "bold" | "highlight" | "minimal" | "creator";
export type AspectRatio = "9:16" | "1:1" | "4:5" | "16:9";

export interface Profile {
  id: string;
  email: string;
  name: string;
  avatar_url: string | null;
  plan: Plan;
  created_at: string;
}

export interface Project {
  id: string;
  user_id: string;
  title: string;
  source_url: string | null;
  source_type: SourceType;
  source_duration: number | null;
  status: ProjectStatus;
  error_message: string | null;
  created_at: string;
  updated_at: string;
}

export interface Moment {
  id: string;
  project_id: string;
  start_time: number;
  end_time: number;
  score: number;
  reason: string;
  hook: string;
  title: string;
  category: string;
  selected: boolean;
  created_at: string;
}

export interface Clip {
  id: string;
  project_id: string;
  moment_id: string;
  title: string;
  status: ClipStatus;
  video_url: string | null;
  thumbnail_url: string | null;
  duration: number | null;
  subtitle_style: SubtitleStyle;
  aspect_ratio: AspectRatio;
  watermark: boolean;
  mock: boolean;
  hook: string | null;
  created_at: string;
}

export interface Usage {
  id: string;
  user_id: string;
  month: string;
  videos_processed: number;
  clips_generated: number;
  minutes_processed: number;
}

export interface PipelineStep {
  type: string;
  label: string;
  status: "complete" | "processing" | "waiting" | "failed";
  progress: number;
}

export interface ProjectStatusView {
  project: Project;
  steps: PipelineStep[];
  estimatedClips: number;
  momentsFound: number;
}

export interface PlanLimits {
  projectsPerMonth: number;
  maxSourceMinutes: number;
  watermark: boolean;
  batchGeneration: boolean;
}
