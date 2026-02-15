"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

export function useAIChat(accountId?: string) {
  const [conversationId] = useState(() => crypto.randomUUID());

  const chat = useChat({
    transport: new DefaultChatTransport({
      api: "/api/ai/chat",
      body: { conversationId, accountId },
    }),
  });

  const { data: suggestions } = useQuery<string[]>({
    queryKey: ["chat-suggestions", accountId],
    queryFn: async () => {
      const url = accountId
        ? `/api/ai/chat/suggestions?accountId=${accountId}`
        : "/api/ai/chat/suggestions";
      const res = await fetch(url);
      if (!res.ok) return [];
      const json = await res.json();
      return json.data ?? [];
    },
    staleTime: 30 * 60 * 1000,
  });

  return {
    ...chat,
    conversationId,
    suggestions: suggestions ?? [],
  };
}
