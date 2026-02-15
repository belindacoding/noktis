import { getAnthropicClient, AI_MODEL } from "./client";
import { buildTradingContext } from "./build-trading-context";
import { buildDataSummaryPrompt, SYSTEM_PROMPTS } from "./prompts";
import { createInsight } from "@/db/queries/insights";

interface GeneratedInsight {
  type: string;
  category: string;
  severity: "info" | "warning" | "critical" | "positive";
  title: string;
  content: string;
  relatedPairs?: string[];
  impact?: string;
}

const INSIGHTS_TOOL = {
  name: "save_insights" as const,
  description: "Save the generated trading insights",
  input_schema: {
    type: "object" as const,
    properties: {
      insights: {
        type: "array" as const,
        items: {
          type: "object" as const,
          properties: {
            type: { type: "string" as const, enum: ["pattern", "alert", "suggestion", "positive"] },
            category: { type: "string" as const, enum: ["session", "pair", "psychology", "risk", "setup"] },
            severity: { type: "string" as const, enum: ["info", "warning", "critical", "positive"] },
            title: { type: "string" as const },
            content: { type: "string" as const },
            relatedPairs: { type: "array" as const, items: { type: "string" as const } },
            impact: { type: "string" as const, enum: ["high", "medium", "low"] },
          },
          required: ["type", "category", "severity", "title", "content"],
        },
      },
    },
    required: ["insights"],
  },
};

const PATTERNS_TOOL = {
  name: "save_patterns" as const,
  description: "Save detected behavioral patterns",
  input_schema: {
    type: "object" as const,
    properties: {
      patterns: {
        type: "array" as const,
        items: {
          type: "object" as const,
          properties: {
            pattern: { type: "string" as const },
            confidence: { type: "number" as const },
            title: { type: "string" as const },
            description: { type: "string" as const },
            impactEstimate: { type: "string" as const },
            recommendation: { type: "string" as const },
          },
          required: ["pattern", "confidence", "title", "description", "recommendation"],
        },
      },
    },
    required: ["patterns"],
  },
};

export async function generateWeeklyInsights(userId: string, accountId?: string) {
  const summary = await buildTradingContext(userId, accountId);

  if (summary.totalTrades === 0) {
    return [];
  }

  const dataPrompt = buildDataSummaryPrompt(summary);
  const client = getAnthropicClient();

  const response = await client.messages.create({
    model: AI_MODEL,
    max_tokens: 2048,
    system: SYSTEM_PROMPTS.weeklyInsights,
    messages: [
      {
        role: "user",
        content: `Here is the trader's data:\n\n${dataPrompt}\n\nAnalyze this data and generate 3-5 actionable insights. Use the save_insights tool to return them.`,
      },
    ],
    tools: [INSIGHTS_TOOL],
    tool_choice: { type: "tool", name: "save_insights" },
  });

  // Extract tool_use response
  const toolBlock = response.content.find((block) => block.type === "tool_use");
  if (!toolBlock || toolBlock.type !== "tool_use") {
    return [];
  }

  const input = toolBlock.input as { insights: GeneratedInsight[] };
  const insights = input.insights ?? [];

  // Insert each insight into database
  const created = [];
  for (const insight of insights) {
    const record = await createInsight({
      userId,
      accountId: accountId ?? null,
      type: insight.type,
      category: insight.category,
      title: insight.title,
      content: insight.content,
      severity: insight.severity,
      aiModel: AI_MODEL,
      metadata: {
        relatedPairs: insight.relatedPairs,
        impact: insight.impact,
        generatedAt: new Date().toISOString(),
      },
    });
    created.push(record);
  }

  return created;
}

export async function detectPatterns(userId: string, accountId?: string) {
  const summary = await buildTradingContext(userId, accountId);

  if (summary.totalTrades === 0) {
    return [];
  }

  const dataPrompt = buildDataSummaryPrompt(summary);
  const client = getAnthropicClient();

  const response = await client.messages.create({
    model: AI_MODEL,
    max_tokens: 2048,
    system: SYSTEM_PROMPTS.patternDetection,
    messages: [
      {
        role: "user",
        content: `Here is the trader's data:\n\n${dataPrompt}\n\nAnalyze this data for behavioral patterns. Use the save_patterns tool to return them.`,
      },
    ],
    tools: [PATTERNS_TOOL],
    tool_choice: { type: "tool", name: "save_patterns" },
  });

  const toolBlock = response.content.find((block) => block.type === "tool_use");
  if (!toolBlock || toolBlock.type !== "tool_use") {
    return [];
  }

  const input = toolBlock.input as {
    patterns: {
      pattern: string;
      confidence: number;
      title: string;
      description: string;
      impactEstimate?: string;
      recommendation: string;
    }[];
  };
  const patterns = input.patterns ?? [];

  const created = [];
  for (const p of patterns) {
    const record = await createInsight({
      userId,
      accountId: accountId ?? null,
      type: "pattern",
      category: "psychology",
      title: p.title,
      content: `${p.description}\n\nRecommendation: ${p.recommendation}`,
      severity: p.confidence >= 0.8 ? "warning" : "info",
      aiModel: AI_MODEL,
      metadata: {
        pattern: p.pattern,
        confidence: p.confidence,
        impactEstimate: p.impactEstimate,
        generatedAt: new Date().toISOString(),
      },
    });
    created.push(record);
  }

  return created;
}
