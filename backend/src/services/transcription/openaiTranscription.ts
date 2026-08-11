import { readFileSync } from "fs";
import OpenAI from "openai";
import { env } from "../../config/env.js";
import type {
  TranscriptionInput,
  TranscriptionProvider,
  TranscriptionResult,
} from "./transcriptionProvider.js";
import type { TranscriptSegment } from "../../types/index.js";

/** OpenAI Whisper transcription. Produces segment + word-level timestamps. */
export class OpenAITranscriptionProvider implements TranscriptionProvider {
  readonly name = "openai";
  private client: OpenAI;

  constructor() {
    this.client = new OpenAI({ apiKey: env.TRANSCRIPTION_API_KEY || env.AI_API_KEY });
  }

  async transcribe(input: TranscriptionInput): Promise<TranscriptionResult> {
    if (!input.audioPath) {
      throw new Error("OpenAI transcription requires a local audio file path.");
    }
    const resp = await this.client.audio.transcriptions.create({
      file: new File([readFileSync(input.audioPath)], "audio.mp3", { type: "audio/mpeg" }),
      model: "whisper-1",
      response_format: "verbose_json",
      timestamp_granularities: ["word", "segment"],
      language: input.language,
    });

    const segments: TranscriptSegment[] = (resp.segments ?? []).map((s, i) => ({
      id: `s${i + 1}`,
      start: s.start,
      end: s.end,
      text: s.text.trim(),
      confidence: s.avg_logprob ? Math.exp(s.avg_logprob) : undefined,
      words: (s.words ?? []).map((w) => ({
        word: w.word,
        start: w.start,
        end: w.end,
      })),
    }));

    return {
      language: resp.language ?? "en",
      text: resp.text,
      segments,
    };
  }
}
