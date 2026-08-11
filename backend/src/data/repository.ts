import type {
  Clip,
  Job,
  Moment,
  Profile,
  Project,
  Transcript,
  Usage,
} from "../types/index.js";

/**
 * Data access abstraction. The application talks only to this interface so the
 * storage backend (local mock files vs Supabase Postgres) can be swapped
 * without touching business logic. In production Supabase enforces Row Level
 * Security; the mock implementation enforces the same ownership rules in code.
 */
export interface Repository {
  // Profiles / users
  createProfile(input: {
    id: string;
    email: string;
    name: string;
    avatar_url?: string | null;
    plan?: Profile["plan"];
  }): Promise<Profile>;
  getProfileById(id: string): Promise<Profile | null>;
  getProfileByEmail(email: string): Promise<Profile | null>;
  updateProfile(
    id: string,
    patch: Partial<Omit<Profile, "id" | "created_at">>,
  ): Promise<Profile>;

  // Projects
  createProject(input: Omit<Project, "created_at" | "updated_at">): Promise<Project>;
  getProject(id: string, userId: string): Promise<Project | null>;
  listProjects(userId: string): Promise<Project[]>;
  updateProject(
    id: string,
    userId: string,
    patch: Partial<Omit<Project, "id" | "user_id" | "created_at" | "updated_at">>,
  ): Promise<Project>;
  deleteProject(id: string, userId: string): Promise<void>;

  // Transcript
  saveTranscript(input: Omit<Transcript, "id" | "created_at">): Promise<Transcript>;
  getTranscript(projectId: string): Promise<Transcript | null>;

  // Moments
  saveMoments(
    projectId: string,
    moments: Omit<Moment, "id" | "project_id" | "created_at" | "selected">[],
  ): Promise<Moment[]>;
  getMoments(projectId: string): Promise<Moment[]>;
  updateMomentSelection(
    projectId: string,
    ids: string[],
    selected: boolean,
  ): Promise<void>;

  // Clips
  createClip(input: Omit<Clip, "id" | "created_at" | "status">): Promise<Clip>;
  getClip(id: string): Promise<Clip | null>;
  listClips(projectId: string): Promise<Clip[]>;
  updateClip(
    id: string,
    patch: Partial<Omit<Clip, "id" | "project_id" | "created_at">>,
  ): Promise<Clip>;

  // Usage
  getUsage(userId: string, month: string): Promise<Usage>;
  incrementUsage(
    userId: string,
    month: string,
    patch: Partial<Pick<Usage, "videos_processed" | "clips_generated" | "minutes_processed">>,
  ): Promise<Usage>;

  // Jobs
  createJob(input: Omit<Job, "id" | "created_at" | "updated_at" | "status" | "progress" | "error">): Promise<Job>;
  updateJob(id: string, patch: Partial<Pick<Job, "status" | "progress" | "error">>): Promise<void>;
  getJob(id: string): Promise<Job | null>;
  listJobs(projectId: string): Promise<Job[]>;
}
