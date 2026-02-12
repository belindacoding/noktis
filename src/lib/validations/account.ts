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

export const updateAccountSchema = createAccountSchema.partial();

export type CreateAccountInput = z.infer<typeof createAccountSchema>;
export type UpdateAccountInput = z.infer<typeof updateAccountSchema>;
