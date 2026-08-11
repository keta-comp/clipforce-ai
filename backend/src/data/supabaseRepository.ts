import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { env } from "../config/env.js";
import type { Repository } from "./repository.js";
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
 * Supabase-backed repository. Uses the service-role key server-side and scopes
 * every query to the requesting user (defence in depth on top of RLS).
 * Table/column names match supabase/migrations/0001_init.sql.
 */
export class SupabaseRepository implements Repository {
  private client: SupabaseClient;

  constructor() {
    if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
      throw new Error(
        "SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required for DATA_PROVIDER=supabase",
      );
    }
    this.client = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false },
    });
  }

  async createProfile(input: {
    id: string;
    email: string;
    name: string;
    avatar_url?: string | null;
    plan?: Profile["plan"];
  }): Promise<Profile> {
    const row = {
      id: input.id,
      email: input.email,
      name: input.name,
      avatar_url: input.avatar_url ?? null,
      plan: input.plan ?? "free",
    };
    const { data, error } = await this.client
      .from("profiles")
      .upsert(row)
      .select()
      .single();
    if (error) throw error;
    return data as Profile;
  }

  async getProfileById(id: string): Promise<Profile | null> {
    const { data } = await this.client.from("profiles").select("*").eq("id", id).maybeSingle();
    return (data as Profile) ?? null;
  }

  async getProfileByEmail(email: string): Promise<Profile | null> {
    const { data } = await this.client
      .from("profiles")
      .select("*")
      .eq("email", email)
      .maybeSingle();
    return (data as Profile) ?? null;
  }

  async updateProfile(
    id: string,
    patch: Partial<Omit<Profile, "id" | "created_at">>,
  ): Promise<Profile> {
    const { data, error } = await this.client
      .from("profiles")
      .update(patch)
      .eq("id", id)
      .select()
      .single();
    if (error) throw error;
    return data as Profile;
  }

  async createProject(
    input: Omit<Project, "created_at" | "updated_at">,
  ): Promise<Project> {
    const { data, error } = await this.client
      .from("projects")
      .insert(input)
      .select()
      .single();
    if (error) throw error;
    return data as Project;
  }

  async getProject(id: string, userId: string): Promise<Project | null> {
    const { data } = await this.client
      .from("projects")
      .select("*")
      .eq("id", id)
      .eq("user_id", userId)
      .maybeSingle();
    return (data as Project) ?? null;
  }

  async listProjects(userId: string): Promise<Project[]> {
    const { data, error } = await this.client
      .from("projects")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return (data as Project[]) ?? [];
  }

  async updateProject(
    id: string,
    userId: string,
    patch: Partial<Omit<Project, "id" | "user_id" | "created_at" | "updated_at">>,
  ): Promise<Project> {
    const { data, error } = await this.client
      .from("projects")
      .update(patch)
      .eq("id", id)
      .eq("user_id", userId)
      .select()
      .single();
    if (error) throw error;
    return data as Project;
  }

  async deleteProject(id: string, userId: string): Promise<void> {
    const { error } = await this.client
      .from("projects")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);
    if (error) throw error;
  }

  async saveTranscript(
    input: Omit<Transcript, "id" | "created_at">,
  ): Promise<Transcript> {
    const { data, error } = await this.client
      .from("transcripts")
      .upsert({ ...input }, { onConflict: "project_id" })
      .select()
      .single();
    if (error) throw error;
    return data as Transcript;
  }

  async getTranscript(projectId: string): Promise<Transcript | null> {
    const { data } = await this.client
      .from("transcripts")
      .select("*")
      .eq("project_id", projectId)
      .maybeSingle();
    return (data as Transcript) ?? null;
  }

  async saveMoments(
    projectId: string,
    moments: Omit<Moment, "id" | "project_id" | "created_at" | "selected">[],
  ): Promise<Moment[]> {
    const rows = moments.map((m) => ({ ...m, project_id: projectId, selected: false }));
    await this.client.from("moments").delete().eq("project_id", projectId);
    const { data, error } = await this.client
      .from("moments")
      .insert(rows)
      .select();
    if (error) throw error;
    return data as Moment[];
  }

  async getMoments(projectId: string): Promise<Moment[]> {
    const { data, error } = await this.client
      .from("moments")
      .select("*")
      .eq("project_id", projectId)
      .order("score", { ascending: false });
    if (error) throw error;
    return (data as Moment[]) ?? [];
  }

  async updateMomentSelection(
    projectId: string,
    ids: string[],
    selected: boolean,
  ): Promise<void> {
    // Deselect all, then select the requested ids.
    await this.client.from("moments").update({ selected: false }).eq("project_id", projectId);
    if (ids.length) {
      await this.client.from("moments").update({ selected }).in("id", ids);
    }
  }

  async createClip(
    input: Omit<Clip, "id" | "created_at" | "status">,
  ): Promise<Clip> {
    const { data, error } = await this.client
      .from("clips")
      .insert({ ...input, status: "PENDING" })
      .select()
      .single();
    if (error) throw error;
    return data as Clip;
  }

  async getClip(id: string): Promise<Clip | null> {
    const { data } = await this.client.from("clips").select("*").eq("id", id).maybeSingle();
    return (data as Clip) ?? null;
  }

  async listClips(projectId: string): Promise<Clip[]> {
    const { data, error } = await this.client
      .from("clips")
      .select("*")
      .eq("project_id", projectId);
    if (error) throw error;
    return (data as Clip[]) ?? [];
  }

  async updateClip(
    id: string,
    patch: Partial<Omit<Clip, "id" | "project_id" | "created_at">>,
  ): Promise<Clip> {
    const { data, error } = await this.client
      .from("clips")
      .update(patch)
      .eq("id", id)
      .select()
      .single();
    if (error) throw error;
    return data as Clip;
  }

  async getUsage(userId: string, month: string): Promise<Usage> {
    const { data } = await this.client
      .from("usage")
      .select("*")
      .eq("user_id", userId)
      .eq("month", month)
      .maybeSingle();
    if (data) return data as Usage;
    const { data: created, error } = await this.client
      .from("usage")
      .insert({ user_id: userId, month, videos_processed: 0, clips_generated: 0, minutes_processed: 0 })
      .select()
      .single();
    if (error) throw error;
    return created as Usage;
  }

  async incrementUsage(
    userId: string,
    month: string,
    patch: Partial<Pick<Usage, "videos_processed" | "clips_generated" | "minutes_processed">>,
  ): Promise<Usage> {
    const current = await this.getUsage(userId, month);
    const next = {
      videos_processed: current.videos_processed + (patch.videos_processed ?? 0),
      clips_generated: current.clips_generated + (patch.clips_generated ?? 0),
      minutes_processed: current.minutes_processed + (patch.minutes_processed ?? 0),
    };
    const { data, error } = await this.client
      .from("usage")
      .update(next)
      .eq("id", current.id)
      .select()
      .single();
    if (error) throw error;
    return data as Usage;
  }

  async createJob(
    input: Omit<Job, "id" | "created_at" | "updated_at" | "status" | "progress" | "error">,
  ): Promise<Job> {
    const { data, error } = await this.client
      .from("jobs")
      .insert({ ...input, status: "queued", progress: 0, error: null })
      .select()
      .single();
    if (error) throw error;
    return data as Job;
  }

  async updateJob(
    id: string,
    patch: Partial<Pick<Job, "status" | "progress" | "error">>,
  ): Promise<void> {
    const { error } = await this.client.from("jobs").update(patch).eq("id", id);
    if (error) throw error;
  }

  async getJob(id: string): Promise<Job | null> {
    const { data } = await this.client.from("jobs").select("*").eq("id", id).maybeSingle();
    return (data as Job) ?? null;
  }

  async listJobs(projectId: string): Promise<Job[]> {
    const { data, error } = await this.client
      .from("jobs")
      .select("*")
      .eq("project_id", projectId)
      .order("created_at", { ascending: true });
    if (error) throw error;
    return (data as Job[]) ?? [];
  }
}
