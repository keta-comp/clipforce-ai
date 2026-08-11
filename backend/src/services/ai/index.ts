import { env } from "../../config/env.js";
import type { AIProvider } from "./aiProvider.js";
import { MockAIProvider } from "./mockAI.js";
import { OpenAIProvider } from "./openaiAI.js";
import { AnthropicProvider } from "./anthropicAI.js";
import { GeminiProvider } from "./geminiAI.js";

let instance: AIProvider | null = null;

export function getAIProvider(): AIProvider {
  if (instance) return instance;
  switch (env.AI_PROVIDER) {
    case "openai":
      instance = new OpenAIProvider();
      break;
    case "anthropic":
      instance = new AnthropicProvider();
      break;
    case "gemini":
      instance = new GeminiProvider();
      break;
    default:
      instance = new MockAIProvider();
  }
  return instance;
}

export * from "./aiProvider.js";
