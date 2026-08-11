import { env } from "../config/env.js";
import { MockRepository } from "./mockRepository.js";
import { SupabaseRepository } from "./supabaseRepository.js";
import type { Repository } from "./repository.js";

let instance: Repository | null = null;

export function getRepository(): Repository {
  if (instance) return instance;
  if (env.DATA_PROVIDER === "supabase") {
    instance = new SupabaseRepository();
  } else {
    instance = new MockRepository();
  }
  return instance;
}

export type { Repository } from "./repository.js";
