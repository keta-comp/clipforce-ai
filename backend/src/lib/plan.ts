import { env } from "../config/env.js";
import type { Plan } from "../types/index.js";

export interface PlanLimits {
  projectsPerMonth: number;
  maxSourceMinutes: number;
  watermark: boolean;
  batchGeneration: boolean;
}

export const PLAN_LIMITS: Record<Plan, PlanLimits> = {
  free: {
    projectsPerMonth: env.FREE_PROJECTS_PER_MONTH,
    maxSourceMinutes: env.FREE_MAX_SOURCE_MINUTES,
    watermark: true,
    batchGeneration: false,
  },
  pro: {
    projectsPerMonth: 50,
    maxSourceMinutes: 120,
    watermark: false,
    batchGeneration: false,
  },
  creator: {
    projectsPerMonth: 200,
    maxSourceMinutes: 240,
    watermark: false,
    batchGeneration: true,
  },
};

export function planLimits(plan: Plan): PlanLimits {
  return PLAN_LIMITS[plan] ?? PLAN_LIMITS.free;
}
