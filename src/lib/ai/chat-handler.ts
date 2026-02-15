import { db } from "@/db";
import { chatMessages } from "@/db/schema";
import { eq, and, asc } from "drizzle-orm";
import { buildTradingContext } from "./build-trading-context";
import { buildDataSummaryPrompt, SYSTEM_PROMPTS } from "./prompts";

export async function buildChatSystemPrompt(
  userId: string,
  accountId?: string
): Promise<string> {
  const summary = await buildTradingContext(userId, accountId);
  const dataPrompt = buildDataSummaryPrompt(summary);
  return SYSTEM_PROMPTS.chat.replace("{DATA_SUMMARY}", dataPrompt);
}

export async function saveChatMessage(
  userId: string,
  conversationId: string,
  role: "user" | "assistant",
  content: string
) {
  const [message] = await db
    .insert(chatMessages)
    .values({
      userId,
      conversationId,
      role,
      content,
    })
    .returning();
  return message;
}

export async function getChatHistory(userId: string, conversationId: string) {
  return db.query.chatMessages.findMany({
    where: and(
      eq(chatMessages.userId, userId),
      eq(chatMessages.conversationId, conversationId)
    ),
    orderBy: [asc(chatMessages.createdAt)],
  });
}
