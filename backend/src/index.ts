import "dotenv/config";
import express, { type NextFunction, type Request, type Response } from "express";
import cors from "cors";
import { mkdirSync } from "fs";
import { env } from "./config/env.js";
import authRoutes from "./routes/auth.js";
import projectRoutes from "./routes/projects.js";
import clipRoutes from "./routes/clips.js";
import usageRoutes from "./routes/usage.js";
import storageRoutes from "./routes/storage.js";

const app = express();

app.use(cors({ origin: env.CORS_ORIGINS, credentials: true }));
app.use(express.json({ limit: "10mb" }));

mkdirSync(env.TEMP_DIR, { recursive: true });

app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    mockMode: env.MOCK_MODE,
    dataProvider: env.DATA_PROVIDER,
    aiProvider: env.AI_PROVIDER,
    transcriptionProvider: env.TRANSCRIPTION_PROVIDER,
    storageProvider: env.STORAGE_PROVIDER,
  });
});

// Public legal/notice endpoint referenced by the UI.
app.get("/api/legal/processing-notice", (_req, res) => {
  res.json({
    notice:
      "ClipForge AI is intended for videos you own, have permission to process, or that are legally provided. Do not use it to bypass DRM, authentication, or access restrictions.",
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/clips", clipRoutes);
app.use("/api/usage", usageRoutes);
app.use("/", storageRoutes);

// 404 for unknown API routes
app.use("/api", (_req, res) => {
  res.status(404).json({ error: "Not found." });
});

// Central error handler — never leak stack traces to clients.
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error("Unhandled error:", err);
  res.status(500).json({ error: "Something went wrong. Please try again." });
});

const port = env.PORT;
app.listen(port, () => {
  console.log(`\n  ClipForge AI backend listening on http://localhost:${port}`);
  console.log(`  Mock mode: ${env.MOCK_MODE ? "ENABLED" : "disabled"}`);
  console.log(`  Data: ${env.DATA_PROVIDER} | AI: ${env.AI_PROVIDER} | Transcription: ${env.TRANSCRIPTION_PROVIDER} | Storage: ${env.STORAGE_PROVIDER}\n`);
});
