import "dotenv/config";

/**
 * Centralised environment access with validation.
 * Never read process.env directly elsewhere — go through `env` so every key
 * is documented and validated in one place.
 */
function bool(value: string | undefined, fallback = false): boolean {
  if (value === undefined) return fallback;
  return ["1", "true", "yes", "on"].includes(value.toLowerCase());
}

function num(value: string | undefined, fallback: number): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

export const env = {
  PORT: num(process.env.PORT, 4000),

  DATA_PROVIDER: (process.env.DATA_PROVIDER || "mock") as "mock" | "supabase",
  SUPABASE_URL: process.env.SUPABASE_URL || "",
  SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY || "",
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY || "",

  JWT_SECRET: process.env.JWT_SECRET || "dev-insecure-secret-change-me",

  AI_PROVIDER: (process.env.AI_PROVIDER || "mock") as
    | "mock"
    | "gemini"
    | "openai"
    | "anthropic",
  AI_API_KEY: process.env.AI_API_KEY || "",
  AI_MODEL: process.env.AI_MODEL || "",

  TRANSCRIPTION_PROVIDER: (process.env.TRANSCRIPTION_PROVIDER || "mock") as
    | "mock"
    | "openai"
    | "deepgram",
  TRANSCRIPTION_API_KEY: process.env.TRANSCRIPTION_API_KEY || "",

  STORAGE_PROVIDER: (process.env.STORAGE_PROVIDER || "mock") as
    | "mock"
    | "supabase",
  STORAGE_BUCKET: process.env.STORAGE_BUCKET || "generated-clips",

  FFMPEG_PATH: process.env.FFMPEG_PATH || "ffmpeg",
  TEMP_DIR: process.env.TEMP_DIR || "./tmp",

  FREE_PROJECTS_PER_MONTH: num(process.env.FREE_PROJECTS_PER_MONTH, 3),
  FREE_MAX_SOURCE_MINUTES: num(process.env.FREE_MAX_SOURCE_MINUTES, 30),

  CORS_ORIGINS: (process.env.CORS_ORIGINS || "http://localhost:5173")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),

  /** True when no real external credentials are configured. */
  get MOCK_MODE(): boolean {
    const aiMock = this.AI_PROVIDER === "mock" || !this.AI_API_KEY;
    const transMock =
      this.TRANSCRIPTION_PROVIDER === "mock" || !this.TRANSCRIPTION_API_KEY;
    const dataMock = this.DATA_PROVIDER === "mock";
    return aiMock && transMock && dataMock;
  },
};

export type Env = typeof env;
