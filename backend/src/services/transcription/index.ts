import { env } from "../../config/env.js";
import type { TranscriptionProvider } from "./transcriptionProvider.js";
import { MockTranscriptionProvider } from "./mockTranscription.js";
import { OpenAITranscriptionProvider } from "./openaiTranscription.js";

let instance: TranscriptionProvider | null = null;

export function getTranscriptionProvider(): TranscriptionProvider {
  if (instance) return instance;
  if (env.TRANSCRIPTION_PROVIDER === "openai" && (env.TRANSCRIPTION_API_KEY || env.AI_API_KEY)) {
    instance = new OpenAITranscriptionProvider();
  } else {
    instance = new MockTranscriptionProvider();
  }
  return instance;
}

export * from "./transcriptionProvider.js";
