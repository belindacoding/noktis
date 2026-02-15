"use client";

import { useRef, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Send, Loader2, MessageSquare } from "lucide-react";
import { useAIChat } from "@/hooks/use-ai-chat";
import { MarkdownMessage } from "./markdown-message";
import { ToolInvocationIndicator } from "./tool-invocation-indicator";

/** Extract tool name from a part type like "tool-getTradesByDateRange" */
function getToolName(partType: string): string | null {
  if (partType.startsWith("tool-")) {
    return partType.slice(5);
  }
  return null;
}

/** Map v6 tool states to simpler call/result for indicator */
function getToolState(
  state: string
): "call" | "partial-call" | "result" {
  if (state === "output-available" || state === "output-error" || state === "output-denied") {
    return "result";
  }
  if (state === "input-streaming") {
    return "partial-call";
  }
  return "call";
}

/** Extract follow-up suggestions from the last assistant message's parts */
function extractFollowUps(
  parts: Array<{ type: string; [key: string]: unknown }>
): string[] {
  for (const part of parts) {
    const toolName = getToolName(part.type);
    if (toolName === "suggestFollowUps" && part.state === "output-available") {
      const output = part.output as
        | { suggestions?: string[] }
        | undefined;
      return output?.suggestions ?? [];
    }
  }
  return [];
}

export function ChatInterface() {
  const { messages, sendMessage, status, suggestions } = useAIChat();
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const isLoading = status === "submitted" || status === "streaming";

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, status]);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`;
    }
  }, [input]);

  function handleSend(text?: string) {
    const trimmed = (text ?? input).trim();
    if (!trimmed || isLoading) return;
    setInput("");
    sendMessage({ text: trimmed });
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  function handleSuggestion(text: string) {
    handleSend(text);
  }

  // Get follow-up suggestions from the last assistant message
  const lastAssistantMessage = [...messages]
    .reverse()
    .find((m) => m.role === "assistant");
  const followUps = lastAssistantMessage
    ? extractFollowUps(lastAssistantMessage.parts as Array<{ type: string; [key: string]: unknown }>)
    : [];

  // Use dynamic suggestions for empty state, fall back to defaults
  const emptyStateSuggestions =
    suggestions.length > 0
      ? suggestions
      : [
          "How am I doing this week?",
          "What sessions should I avoid?",
          "Am I revenge trading?",
          "What's my best currency pair?",
        ];

  return (
    <div className="flex h-[calc(100vh-12rem)] flex-col rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)]">
      {/* Messages area */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && (
          <div className="flex h-full flex-col items-center justify-center gap-6">
            <div className="flex size-14 items-center justify-center rounded-2xl bg-[var(--brand-light)] border border-[var(--brand-border)]">
              <MessageSquare className="size-6 text-[var(--brand-primary)]" />
            </div>
            <div className="text-center">
              <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">
                Ask your AI Coach
              </h3>
              <p className="mt-1 text-[13px] text-[var(--text-muted)]">
                Ask questions about your trading performance, patterns, and strategies.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              {emptyStateSuggestions.map((chip) => (
                <button
                  key={chip}
                  onClick={() => handleSuggestion(chip)}
                  className="rounded-full border border-[var(--border-default)] bg-[var(--bg-subtle)] px-3.5 py-1.5 text-[12px] text-[var(--text-secondary)] transition-colors hover:border-[var(--brand-primary)] hover:text-[var(--text-primary)]"
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((message) => {
          if (message.role === "user") {
            const text = message.parts
              .filter(
                (p): p is { type: "text"; text: string } => p.type === "text"
              )
              .map((p) => p.text)
              .join("");
            if (!text) return null;

            return (
              <div key={message.id} className="flex justify-end">
                <div className="max-w-[85%] rounded-xl bg-[var(--brand-primary)] px-4 py-2.5 text-[13.5px] leading-relaxed text-white sm:max-w-[75%]">
                  <div className="whitespace-pre-wrap">{text}</div>
                </div>
              </div>
            );
          }

          // Assistant message: render parts
          return (
            <div key={message.id} className="flex justify-start">
              <div className="max-w-[85%] space-y-2 sm:max-w-[75%]">
                {message.parts.map((part, idx) => {
                  if (part.type === "text" && part.text) {
                    return (
                      <div
                        key={`${message.id}-text-${idx}`}
                        className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-subtle)] px-4 py-2.5 text-[var(--text-primary)]"
                      >
                        <MarkdownMessage content={part.text} />
                      </div>
                    );
                  }

                  const toolName = getToolName(part.type);
                  if (toolName) {
                    const toolPart = part as {
                      type: string;
                      state: string;
                      toolCallId: string;
                    };
                    return (
                      <ToolInvocationIndicator
                        key={`${message.id}-tool-${toolPart.toolCallId}`}
                        toolName={toolName}
                        state={getToolState(toolPart.state)}
                      />
                    );
                  }

                  return null;
                })}
              </div>
            </div>
          );
        })}

        {status === "submitted" && (
          <div className="flex justify-start">
            <div className="flex items-center gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-subtle)] px-4 py-2.5">
              <Loader2 className="size-3.5 animate-spin text-[var(--brand-primary)]" />
              <span className="text-[13px] text-[var(--text-muted)]">Thinking...</span>
            </div>
          </div>
        )}

        {/* Follow-up suggestions */}
        {followUps.length > 0 && !isLoading && (
          <div className="flex flex-wrap gap-2 pl-0">
            {followUps.map((suggestion) => (
              <button
                key={suggestion}
                onClick={() => handleSuggestion(suggestion)}
                className="rounded-full border border-[var(--border-default)] bg-[var(--bg-subtle)] px-3.5 py-1.5 text-[12px] text-[var(--text-secondary)] transition-colors hover:border-[var(--brand-primary)] hover:text-[var(--text-primary)]"
              >
                {suggestion}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Input area */}
      <div className="border-t border-[var(--border-default)] p-3">
        <div className="flex items-end gap-2">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask about your trading performance..."
            rows={1}
            className="flex-1 resize-none rounded-lg border border-[var(--border-default)] bg-[var(--bg-input)] px-3 py-2 text-[13.5px] text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] focus:border-[var(--border-focus)] focus:outline-none"
          />
          <Button
            type="button"
            size="icon"
            disabled={!input.trim() || isLoading}
            onClick={() => handleSend()}
            className="shrink-0 bg-[var(--brand-primary)] text-white hover:bg-[var(--brand-primary-hover)] disabled:opacity-40"
          >
            <Send className="size-4" />
          </Button>
        </div>
        <p className="mt-1.5 text-center text-[10px] text-[var(--text-faint)]">
          AI analyzes your trade history. It doesn't predict markets or give trade signals.
        </p>
      </div>
    </div>
  );
}
