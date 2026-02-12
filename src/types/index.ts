import type { InferSelectModel } from "drizzle-orm";
import type {
  users,
  accounts,
  trades,
  dailySnapshots,
  aiInsights,
  chatMessages,
  journalEntries,
  propFirmPresets,
  apiKeys,
} from "@/db/schema";

export type User = InferSelectModel<typeof users>;
export type Account = InferSelectModel<typeof accounts>;
export type Trade = InferSelectModel<typeof trades>;
export type DailySnapshot = InferSelectModel<typeof dailySnapshots>;
export type AiInsight = InferSelectModel<typeof aiInsights>;
export type ChatMessage = InferSelectModel<typeof chatMessages>;
export type JournalEntry = InferSelectModel<typeof journalEntries>;
export type PropFirmPreset = InferSelectModel<typeof propFirmPresets>;
export type ApiKey = InferSelectModel<typeof apiKeys>;
