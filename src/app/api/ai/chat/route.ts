import { auth } from "@clerk/nextjs/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { streamText, convertToModelMessages, stepCountIs, type UIMessage } from "ai";
import { getAnthropicProvider, AI_MODEL } from "@/lib/ai/client";
import { buildChatSystemPrompt, saveChatMessage } from "@/lib/ai/chat-handler";
import { rateLimit } from "@/lib/redis";
import { createChatTools } from "@/lib/ai/chat-tools";

function extractTextFromParts(parts: UIMessage["parts"]): string {
  return parts
    .filter((p): p is { type: "text"; text: string } => p.type === "text")
    .map((p) => p.text)
    .join("");
}

export async function POST(req: Request) {
  const { userId: clerkId } = await auth();
  if (!clerkId) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const user = await db.query.users.findFirst({
    where: eq(users.clerkId, clerkId),
  });
  if (!user) {
    return new Response(JSON.stringify({ error: "User not found" }), {
      status: 404,
      headers: { "Content-Type": "application/json" },
    });
  }

  let body: { messages?: UIMessage[]; conversationId?: string; accountId?: string };
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const { messages, conversationId, accountId } = body;

  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    return new Response(JSON.stringify({ error: "Messages required" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  // Rate limit: 20 messages per minute
  const { allowed } = await rateLimit(`chat:${user.id}`, 20, 60 * 1000);
  if (!allowed) {
    return new Response(
      JSON.stringify({ error: "Rate limit exceeded. Please slow down." }),
      { status: 429, headers: { "Content-Type": "application/json" } }
    );
  }

  // Save user message
  const lastMessage = messages[messages.length - 1];
  if (conversationId && lastMessage?.role === "user") {
    const text = extractTextFromParts(lastMessage.parts);
    if (text) {
      await saveChatMessage(user.id, conversationId, "user", text);
    }
  }

  // Build system prompt with trading context
  const systemPrompt = await buildChatSystemPrompt(user.id, accountId);
  const anthropic = getAnthropicProvider();
  const tools = createChatTools(user.id, accountId ?? undefined);
  const modelMessages = await convertToModelMessages(messages, { tools });

  const result = streamText({
    model: anthropic(AI_MODEL),
    system: systemPrompt,
    messages: modelMessages,
    tools,
    stopWhen: stepCountIs(5),
    maxOutputTokens: 2048,
    async onFinish({ text }) {
      if (conversationId && text) {
        await saveChatMessage(user.id, conversationId, "assistant", text);
      }
    },
  });

  return result.toUIMessageStreamResponse();
}
