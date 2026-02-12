import { z } from "zod";

export const propFirmSetupSchema = z.object({
  propFirm: z.string().min(1),
  propPhase: z.enum(["challenge", "verification", "funded"]),
  maxDailyLossPct: z.number().min(0).max(100),
  maxDailyLossAmount: z.number().positive().optional(),
  maxTotalLossPct: z.number().min(0).max(100),
  maxTotalLossAmount: z.number().positive().optional(),
  profitTargetPct: z.number().min(0).max(100),
  profitTargetAmount: z.number().positive().optional(),
  minTradingDays: z.number().int().positive().nullable(),
  maxTradingDays: z.number().int().positive().nullable(),
  challengeStartDate: z.coerce.date().optional(),
  challengeEndDate: z.coerce.date().optional(),
  allowWeekendHolding: z.boolean().default(true),
  allowNewsTrading: z.boolean().default(true),
  maxLotSize: z.number().positive().optional(),
});

export type PropFirmSetupInput = z.infer<typeof propFirmSetupSchema>;
