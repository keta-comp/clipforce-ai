import { SAMPLE_TRANSCRIPT } from "../../mock/sampleData.js";
import type {
  TranscriptionInput,
  TranscriptionProvider,
  TranscriptionResult,
} from "./transcriptionProvider.js";

/** Mock transcription: returns a realistic sample transcript with word timing. */
export class MockTranscriptionProvider implements TranscriptionProvider {
  readonly name = "mock";

  async transcribe(_input: TranscriptionInput): Promise<TranscriptionResult> {
    return {
      language: SAMPLE_TRANSCRIPT.language,
      text: SAMPLE_TRANSCRIPT.text,
      segments: SAMPLE_TRANSCRIPT.segments,
    };
  }
}
