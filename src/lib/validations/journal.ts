import { z } from "zod";

export const journalQuickEntrySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Must be YYYY-MM-DD"),
  moodBefore: z.number().int().min(1).max(5),
  reflection: z.string().max(500).optional(),
  tradingPlan: z.string().max(1000).optional(),
});

export type JournalQuickEntryInput = z.infer<typeof journalQuickEntrySchema>;

export const journalFullEntrySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Must be YYYY-MM-DD"),
  moodBefore: z.number().int().min(1).max(5).optional(),
  moodAfter: z.number().int().min(1).max(5).optional(),
  marketBias: z.enum(["bullish", "bearish", "neutral"]).optional(),
  watchlist: z.array(z.string()).optional(),
  tradingPlan: z.string().max(1000).optional(),
  reflection: z.string().max(2000).optional(),
  lessonsLearned: z.string().max(2000).optional(),
  rulesFollowed: z.boolean().optional(),
  rulesBroken: z.array(z.string()).optional(),
});

export type JournalFullEntryInput = z.infer<typeof journalFullEntrySchema>;
