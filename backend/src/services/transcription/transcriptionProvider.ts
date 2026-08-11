import type { TranscriptSegment } from "../../types/index.js";

export interface TranscriptionInput {
  /** Local audio file path (after extraction) or remote URL. */
  audioPath?: string;
  url?: string;
  language?: string;
}

export interface TranscriptionResult {
  language: string;
  text: string;
  segments: TranscriptSegment[];
}

export interface TranscriptionProvider {
  readonly name: string;
  transcribe(input: TranscriptionInput): Promise<TranscriptionResult>;
}
