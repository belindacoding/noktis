import { ChatInterface } from "@/components/ai/chat-interface";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function AIChatPage() {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Link
          href="/ai-coach"
          className="flex size-8 items-center justify-center rounded-lg border border-[var(--border-default)] text-[var(--text-muted)] transition-colors hover:border-[var(--brand-primary)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="size-4" />
        </Link>
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">
            Chat with AI Coach
          </h1>
          <p className="mt-0.5 text-[13px] text-[var(--text-muted)]">
            Ask questions about your trading performance
          </p>
        </div>
      </div>

      <ChatInterface />
    </div>
  );
}
