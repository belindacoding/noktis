import Anthropic from "@anthropic-ai/sdk";
import { createAnthropic } from "@ai-sdk/anthropic";
import { env } from "@/lib/env";

export const AI_MODEL = "claude-sonnet-4-20250514";

let anthropicClient: Anthropic | null = null;

export function getAnthropicClient(): Anthropic {
  if (anthropicClient) return anthropicClient;

  anthropicClient = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
  return anthropicClient;
}

export function getAnthropicProvider() {
  return createAnthropic({ apiKey: env.ANTHROPIC_API_KEY });
}
