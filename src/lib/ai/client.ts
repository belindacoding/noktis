// Anthropic SDK client setup
// TODO: Initialize when ANTHROPIC_API_KEY is configured

export function getAIClient() {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error("ANTHROPIC_API_KEY environment variable is not set");
  }

  // Will use @anthropic-ai/sdk when ready
  return { apiKey };
}
