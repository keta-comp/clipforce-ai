import OpenAI from "openai";
import { env } from "../../config/env.js";
import { HOOK_SYSTEM_PROMPT, MOMENT_SYSTEM_PROMPT, type AIProvider, type AnalyzeOptions, type MomentAnalysis } from "./aiProvider.js";
import { extractJson, parseMomentAnalysis } from "./llmUtil.js";

export class OpenAIProvider implements AIProvider {
  readonly name = "openai";
  private client: OpenAI;
  private model: string;

  constructor() {
    this.client = new OpenAI({ apiKey: env.AI_API_KEY });
    this.model = env.AI_MODEL || "gpt-4o-mini";
  }

  async analyzeMoments(_text: string, options: AnalyzeOptions): Promise<MomentAnalysis> {
    const completion = await this.client.chat.completions.create({
      model: this.model,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: MOMENT_SYSTEM_PROMPT },
        {
          role: "user",
          content: `Transcript:\n${_text}\n\nReturn up to ${options.count} best moments.`,
        },
      ],
    });
    return parseMomentAnalysis(completion.choices[0].message.content || "{}");
  }

  async generateHooks(input: { title: string; transcriptSnippet: string }) {
    const completion = await this.client.chat.completions.create({
      model: this.model,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: HOOK_SYSTEM_PROMPT },
        {
          role: "user",
          content: `Title: ${input.title}\nSnippet: ${input.transcriptSnippet}`,
        },
      ],
    });
    return extractJson(completion.choices[0].message.content || "{}") as never;
  }
}
