import { z } from "zod";

export const accountTypeSchema = z.enum([
  "prop_challenge",
  "prop_funded",
  "personal",
  "demo",
]);

export const createAccountSchema = z.object({
  name: z.string().min(1).max(100),
  accountType: accountTypeSchema,
  broker: z.string().max(100).optional(),
  platform: z.enum(["mt4", "mt5", "ctrader"]).optional(),
  accountNumber: z.string().max(50).optional(),
  initialBalance: z.number().positive(),
  currency: z.string().length(3).default("USD"),
  leverage: z.string().max(10).optional(),
});

export const createAccountWithPropFirmSchema = createAccountSchema.extend({
  propFirm: z.string().max(100).optional(),
  propPhase: z.enum(["challenge", "verification", "funded"]).optional(),
  maxDailyLossPct: z.number().min(0).max(100).optional(),
  maxTotalLossPct: z.number().min(0).max(100).optional(),
  profitTargetPct: z.number().min(0).max(100).optional(),
  minTradingDays: z.number().int().min(0).optional().nullable(),
  maxTradingDays: z.number().int().min(0).optional().nullable(),
  challengeStartDate: z.string().optional(),
  allowWeekendHolding: z.boolean().optional(),
  allowNewsTrading: z.boolean().optional(),
  maxLotSize: z.number().positive().optional(),
});

export const updateAccountSchema = createAccountWithPropFirmSchema.partial();

export type CreateAccountInput = z.infer<typeof createAccountSchema>;
export type CreateAccountWithPropFirmInput = z.infer<typeof createAccountWithPropFirmSchema>;
export type UpdateAccountInput = z.infer<typeof updateAccountSchema>;
