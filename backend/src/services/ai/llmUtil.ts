import { MomentAnalysisSchema, type MomentAnalysis } from "./aiProvider.js";

/** Pull the first JSON object out of an LLM response (handles code fences). */
export function extractJson(raw: string): unknown {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1] : raw;
  try {
    return JSON.parse(candidate.trim());
  } catch {
    // Fallback: grab the outermost {...} block.
    const start = candidate.indexOf("{");
    const end = candidate.lastIndexOf("}");
    if (start >= 0 && end > start) {
      return JSON.parse(candidate.slice(start, end + 1));
    }
    throw new Error("Could not parse JSON from AI response");
  }
}

export function parseMomentAnalysis(raw: string): MomentAnalysis {
  const data = extractJson(raw);
  const result = MomentAnalysisSchema.safeParse(data);
  if (!result.success) {
    throw new Error("AI returned an invalid moment analysis: " + result.error.message);
  }
  return result.data;
}
