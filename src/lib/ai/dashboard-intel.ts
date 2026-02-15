import { getAnthropicClient, AI_MODEL } from "./client";
import { SYSTEM_PROMPTS, buildDataSummaryPrompt } from "./prompts";
import { buildTradingContext } from "./build-trading-context";
import { detectSession, type ForexSession } from "@/lib/utils/forex";

export interface DashboardIntel {
  briefing: string | null;
  sessionNudge: string | null;
  session: ForexSession | null;
  generatedAt: string;
}

const SESSION_DISPLAY: Record<ForexSession, string> = {
  asian: "Asian Session",
  london_open: "London Open",
  london: "London Session",
  overlap: "London/NY Overlap",
  new_york: "New York Session",
  off_hours: "Off Hours",
};

export async function generateDashboardIntel(params: {
  userId: string;
  accountId?: string;
}): Promise<DashboardIntel> {
  const { userId, accountId } = params;
  const now = new Date();
  const currentSession = detectSession(now);

  // Build trading context (uses its own 1hr Redis cache)
  const summary = await buildTradingContext(userId, accountId);

  // Not enough data for meaningful intel
  if (summary.totalTrades < 5) {
    return {
      briefing: null,
      sessionNudge: null,
      session: currentSession,
      generatedAt: now.toISOString(),
    };
  }

  const dataSummary = buildDataSummaryPrompt(summary);
  const sessionLabel = SESSION_DISPLAY[currentSession];

  const isWeekend = currentSession === "off_hours" && (
    now.getUTCDay() === 0 || now.getUTCDay() === 6 ||
    (now.getUTCDay() === 5 && now.getUTCHours() >= 21)
  );

  const client = getAnthropicClient();

  const response = await client.messages.create({
    model: AI_MODEL,
    max_tokens: 256,
    system: SYSTEM_PROMPTS.dashboardIntel,
    messages: [
      {
        role: "user",
        content: `${dataSummary}\n\nCurrent session: ${sessionLabel}\nIs weekend: ${isWeekend}\nCurrent time (UTC): ${now.toISOString()}`,
      },
    ],
    tools: [
      {
        name: "save_dashboard_intel",
        description: "Save the generated daily briefing and session nudge",
        input_schema: {
          type: "object" as const,
          properties: {
            briefing: {
              type: "string",
              description: "2-3 sentence daily performance briefing with specific numbers",
            },
            sessionNudge: {
              type: ["string", "null"],
              description: "1-2 sentence session-specific coaching nudge, or null if weekend/off_hours",
            },
          },
          required: ["briefing", "sessionNudge"],
        },
      },
    ],
    tool_choice: { type: "tool", name: "save_dashboard_intel" },
  });

  // Parse tool response
  const toolBlock = response.content.find((b) => b.type === "tool_use");

  if (!toolBlock || toolBlock.type !== "tool_use") {
    return {
      briefing: null,
      sessionNudge: null,
      session: currentSession,
      generatedAt: now.toISOString(),
    };
  }

  const input = toolBlock.input as {
    briefing: string;
    sessionNudge: string | null;
  };

  return {
    briefing: input.briefing,
    sessionNudge: input.sessionNudge,
    session: currentSession,
    generatedAt: now.toISOString(),
  };
}
