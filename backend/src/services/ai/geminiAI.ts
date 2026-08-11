import { GoogleGenerativeAI } from "@google/generative-ai";
import { env } from "../../config/env.js";
import { HOOK_SYSTEM_PROMPT, MOMENT_SYSTEM_PROMPT, type AIProvider, type AnalyzeOptions, type MomentAnalysis } from "./aiProvider.js";
import { extractJson, parseMomentAnalysis } from "./llmUtil.js";

export class GeminiProvider implements AIProvider {
  readonly name = "gemini";
  private client: GoogleGenerativeAI;
  private model: string;

  constructor() {
    this.client = new GoogleGenerativeAI(env.AI_API_KEY);
    this.model = env.AI_MODEL || "gemini-1.5-flash";
  }

  async analyzeMoments(_text: string, options: AnalyzeOptions): Promise<MomentAnalysis> {
    const model = this.client.getGenerativeModel({ model: this.model, systemInstruction: MOMENT_SYSTEM_PROMPT });
    const res = await model.generateContent(
      `Transcript:\n${_text}\n\nReturn up to ${options.count} best moments as JSON.`,
    );
    return parseMomentAnalysis(res.response.text());
  }

  async generateHooks(input: { title: string; transcriptSnippet: string }) {
    const model = this.client.getGenerativeModel({ model: this.model, systemInstruction: HOOK_SYSTEM_PROMPT });
    const res = await model.generateContent(
      `Title: ${input.title}\nSnippet: ${input.transcriptSnippet}`,
    );
    return extractJson(res.response.text()) as never;
  }
}
