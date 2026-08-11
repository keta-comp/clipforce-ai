import { z } from "zod";

/** A single candidate short-form moment proposed by the AI. */
export const CandidateMomentSchema = z.object({
  start: z.number().min(0),
  end: z.number().min(0),
  score: z.number().min(0).max(100),
  reason: z.string(),
  hook: z.string(),
  title: z.string(),
  category: z.string(),
});

export type CandidateMoment = z.infer<typeof CandidateMomentSchema>;

export const MomentAnalysisSchema = z.object({
  moments: z.array(CandidateMomentSchema),
});

export type MomentAnalysis = z.infer<typeof MomentAnalysisSchema>;

export interface AnalyzeOptions {
  /** Desired number of moments (3/5/10/15). */
  count: number;
  /** Optional language hint. */
  language?: string;
}

export interface AIProvider {
  readonly name: string;
  /** Identify short-form moments from a transcript. */
  analyzeMoments(
    transcriptText: string,
    options: AnalyzeOptions,
  ): Promise<MomentAnalysis>;
  /** Generate hook/title/description/hashtag variants for a clip. */
  generateHooks(input: {
    title: string;
    transcriptSnippet: string;
  }): Promise<{
    hooks: string[];
    titles: string[];
    description: string;
    hashtags: string[];
  }>;
}

/** System prompt used for moment detection (shared by all LLM providers). */
export const MOMENT_SYSTEM_PROMPT = `You are an expert short-form video editor and content strategist.

Analyze the provided transcript and identify moments with the highest potential for short-form video.

Prioritize:
- strong hooks
- curiosity
- emotional impact
- surprising statements
- useful insights
- complete mini-stories
- controversial but safe discussion
- highly quotable statements
- moments understandable without excessive context

Avoid:
- incomplete sentences
- long introductions
- filler
- repetition
- dead air
- moments requiring unrelated context

Return structured JSON containing an array "moments". Each moment must have:
start_time, end_time (seconds, rounded to integers),
score (0-100 reflecting standalone short-form potential),
reason (one sentence),
hook (a punchy one-liner that could open the clip),
title (short, catchy),
category (e.g. business, education, entertainment, story, tech).

Only return moments that can work as standalone short-form content.
Clips should be 15-90 seconds; prefer 20-60 seconds.`;

export const HOOK_SYSTEM_PROMPT = `You are a social media growth expert. Given a clip title and its transcript snippet, produce:
- 3 alternative hooks (one-liners that grab attention)
- 3 alternative titles
- 1 short description (1-2 sentences)
- 5-8 relevant hashtags (without the # symbol)

Return strict JSON with keys: hooks (array of 3), titles (array of 3), description (string), hashtags (array of strings).`;
