import { randomUUID } from "crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import { dirname, join } from "path";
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

interface DB {
  profiles: Profile[];
  projects: Project[];
  transcripts: Transcript[];
  moments: Moment[];
  clips: Clip[];
  usage: Usage[];
  jobs: Job[];
}

const DB_PATH = join(process.cwd(), "data", "db.json");

function load(): DB {
  if (!existsSync(DB_PATH)) {
    const empty: DB = {
      profiles: [],
      projects: [],
      transcripts: [],
      moments: [],
      clips: [],
      usage: [],
      jobs: [],
    };
    persist(empty);
    return empty;
  }
  return JSON.parse(readFileSync(DB_PATH, "utf-8")) as DB;
}

function persist(db: DB): void {
  mkdirSync(dirname(DB_PATH), { recursive: true });
  writeFileSync(DB_PATH, JSON.stringify(db, null, 2), "utf-8");
}

function now(): string {
  return new Date().toISOString();
}

/**
 * File-backed repository used for local development and demos. It mimics the
 * ownership rules that Supabase RLS enforces: every read/list is scoped to the
 * requesting user where applicable.
 */
export class MockRepository implements Repository {
  private db(): DB {
    return load();
  }
  private save(db: DB): void {
    persist(db);
  }

  async createProfile(input: {
    id: string;
    email: string;
    name: string;
    avatar_url?: string | null;
    plan?: Profile["plan"];
  }): Promise<Profile> {
    const db = this.db();
    const profile: Profile = {
      id: input.id,
      email: input.email,
      name: input.name,
      avatar_url: input.avatar_url ?? null,
      plan: input.plan ?? "free",
      created_at: now(),
    };
    db.profiles.push(profile);
    this.save(db);
    return profile;
  }

  async getProfileById(id: string): Promise<Profile | null> {
    return this.db().profiles.find((p) => p.id === id) ?? null;
  }

  async getProfileByEmail(email: string): Promise<Profile | null> {
    return this.db().profiles.find((p) => p.email === email) ?? null;
  }

  async updateProfile(
    id: string,
    patch: Partial<Omit<Profile, "id" | "created_at">>,
  ): Promise<Profile> {
    const db = this.db();
    const p = db.profiles.find((x) => x.id === id);
    if (!p) throw new Error("Profile not found");
    Object.assign(p, patch);
    this.save(db);
    return p;
  }

  async createProject(
    input: Omit<Project, "created_at" | "updated_at">,
  ): Promise<Project> {
    const db = this.db();
    const ts = now();
    const project: Project = { ...input, created_at: ts, updated_at: ts };
    db.projects.push(project);
    this.save(db);
    return project;
  }

  async getProject(id: string, userId: string): Promise<Project | null> {
    const p = this.db().projects.find((x) => x.id === id);
    if (!p || p.user_id !== userId) return null;
    return p;
  }

  async listProjects(userId: string): Promise<Project[]> {
    return this.db()
      .projects.filter((p) => p.user_id === userId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  async updateProject(
    id: string,
    userId: string,
    patch: Partial<Omit<Project, "id" | "user_id" | "created_at" | "updated_at">>,
  ): Promise<Project> {
    const db = this.db();
    const p = db.projects.find((x) => x.id === id && x.user_id === userId);
    if (!p) throw new Error("Project not found");
    Object.assign(p, patch, { updated_at: now() });
    this.save(db);
    return p;
  }

  async deleteProject(id: string, userId: string): Promise<void> {
    const db = this.db();
    db.projects = db.projects.filter(
      (p) => !(p.id === id && p.user_id === userId),
    );
    this.save(db);
  }

  async saveTranscript(
    input: Omit<Transcript, "id" | "created_at">,
  ): Promise<Transcript> {
    const db = this.db();
    const existing = db.transcripts.find((t) => t.project_id === input.project_id);
    const transcript: Transcript = { ...input, id: existing?.id ?? randomUUID(), created_at: now() };
    if (existing) {
      Object.assign(existing, input, { id: existing.id });
    } else {
      db.transcripts.push(transcript);
    }
    this.save(db);
    return transcript;
  }

  async getTranscript(projectId: string): Promise<Transcript | null> {
    return this.db().transcripts.find((t) => t.project_id === projectId) ?? null;
  }

  async saveMoments(
    projectId: string,
    moments: Omit<Moment, "id" | "project_id" | "created_at" | "selected">[],
  ): Promise<Moment[]> {
    const db = this.db();
    db.moments = db.moments.filter((m) => m.project_id !== projectId);
    const created: Moment[] = moments.map((m) => ({
      ...m,
      id: randomUUID(),
      project_id: projectId,
      selected: false,
      created_at: now(),
    }));
    db.moments.push(...created);
    this.save(db);
    return created;
  }

  async getMoments(projectId: string): Promise<Moment[]> {
    return this.db().moments.filter((m) => m.project_id === projectId);
  }

  async updateMomentSelection(
    projectId: string,
    ids: string[],
    selected: boolean,
  ): Promise<void> {
    const db = this.db();
    for (const m of db.moments) {
      if (m.project_id === projectId) {
        m.selected = ids.includes(m.id) ? selected : false;
      }
    }
    this.save(db);
  }

  async createClip(
    input: Omit<Clip, "id" | "created_at" | "status">,
  ): Promise<Clip> {
    const db = this.db();
    const clip: Clip = { ...input, id: randomUUID(), status: "PENDING", created_at: now() };
    db.clips.push(clip);
    this.save(db);
    return clip;
  }

  async getClip(id: string): Promise<Clip | null> {
    return this.db().clips.find((c) => c.id === id) ?? null;
  }

  async listClips(projectId: string): Promise<Clip[]> {
    return this.db().clips.filter((c) => c.project_id === projectId);
  }

  async updateClip(
    id: string,
    patch: Partial<Omit<Clip, "id" | "project_id" | "created_at">>,
  ): Promise<Clip> {
    const db = this.db();
    const c = db.clips.find((x) => x.id === id);
    if (!c) throw new Error("Clip not found");
    Object.assign(c, patch);
    this.save(db);
    return c;
  }

  async getUsage(userId: string, month: string): Promise<Usage> {
    const db = this.db();
    let u = db.usage.find((x) => x.user_id === userId && x.month === month);
    if (!u) {
      u = {
        id: randomUUID(),
        user_id: userId,
        month,
        videos_processed: 0,
        clips_generated: 0,
        minutes_processed: 0,
      };
      db.usage.push(u);
      this.save(db);
    }
    return u;
  }

  async incrementUsage(
    userId: string,
    month: string,
    patch: Partial<Pick<Usage, "videos_processed" | "clips_generated" | "minutes_processed">>,
  ): Promise<Usage> {
    const u = await this.getUsage(userId, month);
    u.videos_processed += patch.videos_processed ?? 0;
    u.clips_generated += patch.clips_generated ?? 0;
    u.minutes_processed += patch.minutes_processed ?? 0;
    const db = this.db();
    const idx = db.usage.findIndex((x) => x.id === u.id);
    if (idx >= 0) db.usage[idx] = u;
    this.save(db);
    return u;
  }

  async createJob(
    input: Omit<Job, "id" | "created_at" | "updated_at" | "status" | "progress" | "error">,
  ): Promise<Job> {
    const db = this.db();
    const ts = now();
    const job: Job = {
      ...input,
      id: randomUUID(),
      status: "queued",
      progress: 0,
      error: null,
      created_at: ts,
      updated_at: ts,
    };
    db.jobs.push(job);
    this.save(db);
    return job;
  }

  async updateJob(
    id: string,
    patch: Partial<Pick<Job, "status" | "progress" | "error">>,
  ): Promise<void> {
    const db = this.db();
    const j = db.jobs.find((x) => x.id === id);
    if (j) {
      Object.assign(j, patch, { updated_at: now() });
      this.save(db);
    }
  }

  async getJob(id: string): Promise<Job | null> {
    return this.db().jobs.find((j) => j.id === id) ?? null;
  }

  async listJobs(projectId: string): Promise<Job[]> {
    return this.db().jobs.filter((j) => j.project_id === projectId);
  }
}
