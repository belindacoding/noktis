import { z } from "zod";

export const chatMessageSchema = z.object({
  messages: z.array(
    z.object({
      role: z.enum(["user", "assistant"]),
      content: z.string().min(1).max(4000),
    })
  ).min(1),
  conversationId: z.string().uuid().optional(),
  accountId: z.string().uuid().optional(),
});

export const generateInsightsSchema = z.object({
  accountId: z.string().uuid().optional(),
  type: z.enum(["weekly", "patterns"]),
});

export const dashboardIntelQuerySchema = z.object({
  accountId: z.string().uuid().optional(),
});

export const insightActionSchema = z.object({
  insightId: z.string().uuid(),
  action: z.enum(["read", "dismiss"]),
});
