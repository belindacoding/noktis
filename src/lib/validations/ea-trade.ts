import { z } from "zod";

export const eaTradeSchema = z.object({
  ticket: z.number().int().positive(),
  symbol: z.string().min(1).max(20),
  type: z.enum(["buy", "sell"]),
  lots: z.number().positive().max(1000),
  openPrice: z.number().positive(),
  closePrice: z.number().optional(), // absent for open trades
  openTime: z.string().min(1), // "YYYY.MM.DD HH:MM:SS" from MT4/MT5
  closeTime: z.string().optional(), // absent for open trades
  profit: z.number(),
  commission: z.number().default(0),
  swap: z.number().default(0),
  stopLoss: z.number().optional(),
  takeProfit: z.number().optional(),
  magicNumber: z.number().int().optional(),
  comment: z.string().max(500).optional(),
  accountNumber: z.string().min(1).max(50),
  platform: z.enum(["mt4", "mt5"]),
  status: z.enum(["open", "closed"]).default("closed"),
  accountBalance: z.number().optional(),
  broker: z.string().max(100).optional(),
  accountCurrency: z.string().max(10).optional(),
});

export const eaWebhookPayloadSchema = z.object({
  trades: z.array(eaTradeSchema).min(1).max(50),
});

export type EaTrade = z.infer<typeof eaTradeSchema>;
export type EaWebhookPayload = z.infer<typeof eaWebhookPayloadSchema>;
