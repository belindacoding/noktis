import { tool } from "ai";
import { z } from "zod";
import {
  getTradesByDateRange,
  getOpenTradesByUserId,
  getFilteredTrades,
  updateTrade,
} from "@/db/queries/trades";
import { getAccountsByUserId } from "@/db/queries/accounts";
import {
  getActiveAlerts,
  createInsight,
} from "@/db/queries/insights";
import {
  createJournalEntry,
  getJournalEntryByDate,
  updateJournalEntry,
} from "@/db/queries/journal";
import {
  calculateTradeStats,
  calculateSessionStats,
  calculatePairStats,
  toNum,
} from "@/lib/utils/analytics";
import { computeAccountCompliance } from "@/lib/utils/compliance";
import { getAccountById } from "@/db/queries/accounts";

const EMOTION_TAGS = [
  "calm",
  "confident",
  "fearful",
  "fomo",
  "revenge",
  "bored",
  "anxious",
  "greedy",
  "disciplined",
] as const;

const INSIGHT_CATEGORIES = [
  "session",
  "pair",
  "psychology",
  "risk",
  "setup",
  "market",
] as const;

const INSIGHT_SEVERITIES = ["info", "warning", "critical", "positive"] as const;

/** Slim trade projection sent to the model */
function slimTrade(t: {
  id: string;
  symbol: string;
  direction: string;
  lotSize: string | number;
  pips: string | number | null;
  profitLoss: string | number | null;
  openedAt: Date;
  closedAt: Date | null;
  session: string | null;
  emotionTag: string | null;
  setupTags: string[] | null;
  rMultiple: string | number | null;
  notesAfter: string | null;
  status: string;
}) {
  return {
    id: t.id,
    symbol: t.symbol,
    direction: t.direction,
    lotSize: toNum(t.lotSize),
    pips: toNum(t.pips),
    profitLoss: toNum(t.profitLoss),
    openedAt: t.openedAt.toISOString(),
    closedAt: t.closedAt?.toISOString() ?? null,
    session: t.session,
    emotionTag: t.emotionTag,
    setupTags: t.setupTags,
    rMultiple: toNum(t.rMultiple),
    notesAfter: t.notesAfter,
    status: t.status,
  };
}

export function createChatTools(userId: string, accountId?: string) {
  return {
    // ── Read tools ──────────────────────────────────────────────

    getTradesByDateRange: tool({
      description:
        "Fetch the user's trades within a date range, optionally filtered by symbol or session. Returns up to 50 trades with key fields.",
      inputSchema: z.object({
        startDate: z.string().describe("ISO date string, e.g. 2025-01-01"),
        endDate: z.string().describe("ISO date string, e.g. 2025-01-31"),
        symbol: z
          .string()
          .optional()
          .describe("Currency pair filter, e.g. EURUSD"),
        session: z
          .string()
          .optional()
          .describe(
            "Session filter: asian, london_open, london, overlap, new_york, off_hours"
          ),
      }),
      execute: async ({ startDate, endDate, symbol, session }) => {
        const trades = await getTradesByDateRange(
          userId,
          new Date(startDate),
          new Date(endDate)
        );
        let filtered = trades;
        if (symbol)
          filtered = filtered.filter(
            (t) => t.symbol.toUpperCase() === symbol.toUpperCase()
          );
        if (session) filtered = filtered.filter((t) => t.session === session);
        return filtered.slice(0, 50).map(slimTrade);
      },
    }),

    getTradeStats: tool({
      description:
        "Calculate aggregate trade statistics (win rate, P&L, profit factor, streaks, etc.) for a date range, optionally filtered by symbol or session.",
      inputSchema: z.object({
        startDate: z
          .string()
          .optional()
          .describe("ISO date string. Defaults to 90 days ago."),
        endDate: z
          .string()
          .optional()
          .describe("ISO date string. Defaults to today."),
        symbol: z.string().optional().describe("Currency pair filter"),
        session: z.string().optional().describe("Session filter"),
      }),
      execute: async ({ startDate, endDate, symbol, session }) => {
        const start = startDate
          ? new Date(startDate)
          : new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
        const end = endDate ? new Date(endDate) : new Date();
        const trades = await getTradesByDateRange(userId, start, end);
        let filtered = trades;
        if (symbol)
          filtered = filtered.filter(
            (t) => t.symbol.toUpperCase() === symbol.toUpperCase()
          );
        if (session) filtered = filtered.filter((t) => t.session === session);
        return calculateTradeStats(filtered);
      },
    }),

    getSessionBreakdown: tool({
      description:
        "Get trading performance broken down by forex session (Asian, London, NY, etc.).",
      inputSchema: z.object({
        startDate: z
          .string()
          .optional()
          .describe("ISO date string. Defaults to 90 days ago."),
        endDate: z
          .string()
          .optional()
          .describe("ISO date string. Defaults to today."),
      }),
      execute: async ({ startDate, endDate }) => {
        const start = startDate
          ? new Date(startDate)
          : new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
        const end = endDate ? new Date(endDate) : new Date();
        const trades = await getTradesByDateRange(userId, start, end);
        return calculateSessionStats(trades);
      },
    }),

    getPairBreakdown: tool({
      description:
        "Get trading performance broken down by currency pair (symbol).",
      inputSchema: z.object({
        startDate: z
          .string()
          .optional()
          .describe("ISO date string. Defaults to 90 days ago."),
        endDate: z
          .string()
          .optional()
          .describe("ISO date string. Defaults to today."),
      }),
      execute: async ({ startDate, endDate }) => {
        const start = startDate
          ? new Date(startDate)
          : new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
        const end = endDate ? new Date(endDate) : new Date();
        const trades = await getTradesByDateRange(userId, start, end);
        return calculatePairStats(trades);
      },
    }),

    getOpenPositions: tool({
      description: "Get the user's currently open positions/trades.",
      inputSchema: z.object({}),
      execute: async () => {
        const trades = await getOpenTradesByUserId(userId);
        return trades.slice(0, 50).map(slimTrade);
      },
    }),

    getAccountInfo: tool({
      description:
        "Get the user's trading account information (balances, broker, account type, etc.).",
      inputSchema: z.object({}),
      execute: async () => {
        const accounts = await getAccountsByUserId(userId);
        return accounts.map((a) => ({
          id: a.id,
          name: a.name,
          accountType: a.accountType,
          broker: a.broker,
          platform: a.platform,
          initialBalance: toNum(a.initialBalance),
          currentBalance: toNum(a.currentBalance ?? a.initialBalance),
          currency: a.currency,
          propFirm: a.propFirm,
          propPhase: a.propPhase,
          isActive: a.isActive,
        }));
      },
    }),

    getComplianceStatus: tool({
      description:
        "Get prop firm compliance status for a specific account (daily loss, total drawdown, profit target progress, etc.).",
      inputSchema: z.object({
        accountId: z
          .string()
          .describe("The account ID to check compliance for"),
      }),
      execute: async ({ accountId: targetAccountId }) => {
        const account = await getAccountById(targetAccountId);
        if (!account || account.userId !== userId) {
          return { error: "Account not found or not owned by user" };
        }
        if (
          account.accountType !== "prop_challenge" &&
          account.accountType !== "prop_funded"
        ) {
          return { error: "Account is not a prop firm account" };
        }
        const result = await computeAccountCompliance(account);
        return {
          accountName: result.accountName,
          propFirm: result.propFirm,
          propPhase: result.propPhase,
          initialBalance: result.initialBalance,
          currentBalance: result.currentBalance,
          todayPnl: result.todayPnl,
          highWaterMark: result.highWaterMark,
          tradingDayCount: result.tradingDayCount,
          compliance: result.compliance,
        };
      },
    }),

    getActiveAlerts: tool({
      description:
        "Get active (unread, undismissed) compliance alerts for the user.",
      inputSchema: z.object({}),
      execute: async () => {
        const alerts = await getActiveAlerts(userId);
        return alerts.map((a) => ({
          id: a.id,
          title: a.title,
          content: a.content,
          severity: a.severity,
          createdAt: a.createdAt.toISOString(),
        }));
      },
    }),

    // ── Write tools ──────────────────────────────────────────────

    tagTradeEmotion: tool({
      description:
        "Tag a trade with an emotion/psychology label. Only use when the user explicitly asks to tag a trade.",
      inputSchema: z.object({
        tradeId: z.string().describe("The trade ID to tag"),
        emotionTag: z
          .enum(EMOTION_TAGS)
          .describe("The emotion tag to apply"),
      }),
      execute: async ({ tradeId, emotionTag }) => {
        const updated = await updateTrade(tradeId, userId, { emotionTag });
        if (!updated) return { error: "Trade not found or not owned by user" };
        return {
          success: true,
          tradeId: updated.id,
          symbol: updated.symbol,
          emotionTag: updated.emotionTag,
        };
      },
    }),

    tagTradeSetup: tool({
      description:
        "Tag a trade with setup type labels. Only use when the user explicitly asks to tag a trade's setup.",
      inputSchema: z.object({
        tradeId: z.string().describe("The trade ID to tag"),
        setupTags: z
          .array(z.string())
          .describe(
            "Setup tags to apply, e.g. ['breakout', 'trend_follow']"
          ),
      }),
      execute: async ({ tradeId, setupTags }) => {
        const updated = await updateTrade(tradeId, userId, { setupTags });
        if (!updated) return { error: "Trade not found or not owned by user" };
        return {
          success: true,
          tradeId: updated.id,
          symbol: updated.symbol,
          setupTags: updated.setupTags,
        };
      },
    }),

    addTradeNotes: tool({
      description:
        "Add post-trade notes/reflection to a trade. Only use when the user explicitly asks to add notes.",
      inputSchema: z.object({
        tradeId: z.string().describe("The trade ID to add notes to"),
        notesAfter: z
          .string()
          .describe("The post-trade notes/reflection text"),
      }),
      execute: async ({ tradeId, notesAfter }) => {
        const updated = await updateTrade(tradeId, userId, { notesAfter });
        if (!updated) return { error: "Trade not found or not owned by user" };
        return {
          success: true,
          tradeId: updated.id,
          symbol: updated.symbol,
        };
      },
    }),

    createJournalEntry: tool({
      description:
        "Create or update a daily journal entry. Only use when the user explicitly asks to create a journal entry.",
      inputSchema: z.object({
        date: z
          .string()
          .describe("The date for the journal entry, e.g. 2025-01-15"),
        reflection: z
          .string()
          .optional()
          .describe("Post-market reflection text"),
        lessonsLearned: z
          .string()
          .optional()
          .describe("Key lessons from the trading day"),
        marketBias: z
          .enum(["bullish", "bearish", "neutral"])
          .optional()
          .describe("Pre-market directional bias"),
        tradingPlan: z
          .string()
          .optional()
          .describe("Pre-market trading plan"),
        moodBefore: z
          .number()
          .min(1)
          .max(5)
          .optional()
          .describe("Mood before trading (1-5)"),
        moodAfter: z
          .number()
          .min(1)
          .max(5)
          .optional()
          .describe("Mood after trading (1-5)"),
      }),
      execute: async ({
        date,
        reflection,
        lessonsLearned,
        marketBias,
        tradingPlan,
        moodBefore,
        moodAfter,
      }) => {
        // Check for existing entry on this date
        const existing = await getJournalEntryByDate(userId, date);
        if (existing) {
          const updated = await updateJournalEntry(existing.id, userId, {
            ...(reflection !== undefined && { reflection }),
            ...(lessonsLearned !== undefined && { lessonsLearned }),
            ...(marketBias !== undefined && { marketBias }),
            ...(tradingPlan !== undefined && { tradingPlan }),
            ...(moodBefore !== undefined && { moodBefore }),
            ...(moodAfter !== undefined && { moodAfter }),
          });
          return {
            success: true,
            action: "updated",
            entryId: updated.id,
            date,
          };
        }

        const entry = await createJournalEntry({
          userId,
          date,
          reflection,
          lessonsLearned,
          marketBias,
          tradingPlan,
          moodBefore,
          moodAfter,
        });
        return { success: true, action: "created", entryId: entry.id, date };
      },
    }),

    createCustomInsight: tool({
      description:
        "Create a custom AI insight/alert for the user. Only use when generating a specific actionable insight based on analysis.",
      inputSchema: z.object({
        title: z
          .string()
          .describe("Short headline for the insight (max 60 chars)"),
        content: z.string().describe("Detailed insight content"),
        category: z.enum(INSIGHT_CATEGORIES).describe("Insight category"),
        severity: z.enum(INSIGHT_SEVERITIES).describe("Severity level"),
      }),
      execute: async ({ title, content, category, severity }) => {
        const insight = await createInsight({
          userId,
          accountId: accountId ?? null,
          type: "suggestion",
          category,
          title,
          content,
          severity,
          aiModel: "chat",
        });
        return { success: true, insightId: insight.id, title };
      },
    }),

    // ── Follow-up tool ────────────────────────────────────────────

    suggestFollowUps: tool({
      description:
        "Suggest 1-3 follow-up questions the user might want to ask next. ALWAYS call this after answering the user's question.",
      inputSchema: z.object({
        suggestions: z
          .array(z.string())
          .min(1)
          .max(3)
          .describe("Follow-up question suggestions"),
      }),
      execute: async ({ suggestions }) => {
        return { suggestions };
      },
    }),
  };
}
