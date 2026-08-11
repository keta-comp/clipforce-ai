import { SAMPLE_MOMENTS } from "../../mock/sampleData.js";
import type { AIProvider, AnalyzeOptions, MomentAnalysis } from "./aiProvider.js";

/**
 * Mock AI provider. Returns curated sample moments and hooks so the entire
 * product flow is exercisable without API keys. Clearly not a real model.
 */
export class MockAIProvider implements AIProvider {
  readonly name = "mock";

  async analyzeMoments(
    _transcriptText: string,
    options: AnalyzeOptions,
  ): Promise<MomentAnalysis> {
    const sorted = [...SAMPLE_MOMENTS].sort((a, b) => b.score - a.score);
    return { moments: sorted.slice(0, Math.max(1, options.count)) };
  }

  async generateHooks(input: { title: string; transcriptSnippet: string }) {
    const base = input.title;
    return {
      hooks: [
        `You are probably making this mistake with ${base}.`,
        `This changed everything for me.`,
        `Nobody talks about this.`,
      ],
      titles: [base, `${base} (The Real Reason)`, `What I Wish I Knew About ${base}`],
      description: `A short, punchy clip from "${base}". Save this if you are working on the same thing.`,
      hashtags: ["shorts", "creator", "youtubetips", "content", "growth", "fyp", "edutok"],
    };
  }
}
