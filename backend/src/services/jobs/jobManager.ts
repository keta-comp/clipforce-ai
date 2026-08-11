import { getRepository } from "../../data/index.js";
import type { JobType, ProjectStatus } from "../../types/index.js";

const repo = getRepository();

export function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

/**
 * Tracks pipeline progress. Each pipeline step is one persisted Job row so the
 * client can poll exact state; the project status mirrors the active step.
 */
export class JobManager {
  async beginStep(projectId: string, userId: string, type: JobType): Promise<string> {
    const job = await repo.createJob({ project_id: projectId, type });
    await repo.updateProject(projectId, userId, { status: type as ProjectStatus });
    await repo.updateJob(job.id, { status: "running", progress: 5 });
    return job.id;
  }

  async progress(jobId: string, progress: number): Promise<void> {
    await repo.updateJob(jobId, { progress: Math.min(99, Math.max(0, progress)) });
  }

  async completeStep(jobId: string): Promise<void> {
    await repo.updateJob(jobId, { status: "completed", progress: 100 });
  }

  async failStep(jobId: string, error: string): Promise<void> {
    await repo.updateJob(jobId, { status: "failed", error });
  }

  async setProjectStatus(
    projectId: string,
    userId: string,
    status: ProjectStatus,
  ): Promise<void> {
    await repo.updateProject(projectId, userId, { status });
  }

  async failProject(
    projectId: string,
    userId: string,
    error: string,
  ): Promise<void> {
    await repo.updateProject(projectId, userId, {
      status: "FAILED",
      error_message: error,
    });
  }
}

export const jobManager = new JobManager();
export { repo };
