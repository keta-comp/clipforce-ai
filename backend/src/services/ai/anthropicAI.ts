import Anthropic from "@anthropic-ai/sdk";
import { env } from "../../config/env.js";
import { HOOK_SYSTEM_PROMPT, MOMENT_SYSTEM_PROMPT, type AIProvider, type AnalyzeOptions, type MomentAnalysis } from "./aiProvider.js";
import { extractJson, parseMomentAnalysis } from "./llmUtil.js";

export class AnthropicProvider implements AIProvider {
  readonly name = "anthropic";
  private client: Anthropic;
  private model: string;

  constructor() {
    this.client = new Anthropic({ apiKey: env.AI_API_KEY });
    this.model = env.AI_MODEL || "claude-3-5-sonnet-latest";
  }

  async analyzeMoments(_text: string, options: AnalyzeOptions): Promise<MomentAnalysis> {
    const msg = await this.client.messages.create({
      model: this.model,
      max_tokens: 2048,
      system: MOMENT_SYSTEM_PROMPT,
      messages: [
        {
          role: "user",
          content: `Transcript:\n${_text}\n\nReturn up to ${options.count} best moments as JSON.`,
        },
      ],
    });
    const text = msg.content
      .filter((b: { type: string }) => b.type === "text")
      .map((b: { text: string }) => b.text)
      .join("\n");
    return parseMomentAnalysis(text);
  }

  async generateHooks(input: { title: string; transcriptSnippet: string }) {
    const msg = await this.client.messages.create({
      model: this.model,
      max_tokens: 1024,
      system: HOOK_SYSTEM_PROMPT,
      messages: [
        {
          role: "user",
          content: `Title: ${input.title}\nSnippet: ${input.transcriptSnippet}`,
        },
      ],
    });
    const text = msg.content
      .filter((b: { type: string }) => b.type === "text")
      .map((b: { text: string }) => b.text)
      .join("\n");
    return extractJson(text) as never;
  }
}
