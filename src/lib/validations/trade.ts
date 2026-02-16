import { z } from "zod";

export const tradeDirectionSchema = z.enum(["long", "short"]);

export const tradeStatusSchema = z.enum(["open", "closed", "cancelled"]);

export const emotionTagSchema = z.enum([
  "calm",
  "confident",
  "fearful",
  "fomo",
  "revenge",
  "bored",
  "anxious",
  "greedy",
  "disciplined",
]);

export const setupTagSchema = z.enum([
  "breakout",
  "pullback",
  "trend_follow",
  "reversal",
  "range_trade",
  "news_trade",
  "supply_demand",
  "fib_retracement",
  "order_block",
]);

export const createTradeSchema = z.object({
  accountId: z.string().uuid(),
  symbol: z.string().min(3).max(10),
  direction: tradeDirectionSchema,
  lotSize: z.number().positive().max(1000),
  entryPrice: z.number().positive(),
  exitPrice: z.number().positive().optional(),
  stopLoss: z.number().positive().optional(),
  takeProfit: z.number().positive().optional(),
  profitLoss: z.number().optional(),
  commission: z.number().optional(),
  swap: z.number().optional(),
  openedAt: z.coerce.date(),
  closedAt: z.coerce.date().optional(),
  status: tradeStatusSchema.default("open"),
  setupTags: z.array(setupTagSchema).optional(),
  emotionTag: emotionTagSchema.optional(),
  confidence: z.number().int().min(1).max(5).optional(),
  notesBefore: z.string().max(2000).optional(),
  notesAfter: z.string().max(2000).optional(),
  isPlanned: z.boolean().optional(),
  ruleFollowed: z.boolean().optional(),
});

export const updateTradeSchema = createTradeSchema.partial();

export type CreateTradeInput = z.infer<typeof createTradeSchema>;
export type UpdateTradeInput = z.infer<typeof updateTradeSchema>;
