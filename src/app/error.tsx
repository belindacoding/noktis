"use client";

import { useEffect } from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function RootError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Root error:", error);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg-base)]">
      <div className="flex flex-col items-center gap-4 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--color-loss-bg)] border border-[var(--color-loss-border)]">
          <AlertTriangle className="h-6 w-6 text-[var(--color-loss)]" />
        </div>
        <div>
          <h2 className="text-[16px] font-semibold text-[var(--text-primary)]">
            Something went wrong
          </h2>
          <p className="mt-1 max-w-sm text-[13px] text-[var(--text-muted)]">
            {error.message || "An unexpected error occurred. Please try again."}
          </p>
        </div>
        <Button
          onClick={reset}
          variant="outline"
          className="border-[var(--border-default)]"
        >
          Try again
        </Button>
      </div>
    </div>
  );
}
