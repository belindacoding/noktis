import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg-base)]">
      <div className="flex flex-col items-center gap-4 text-center">
        <p className="text-[64px] font-bold leading-none text-[var(--text-muted)]">
          404
        </p>
        <div>
          <h2 className="text-[16px] font-semibold text-[var(--text-primary)]">
            Page not found
          </h2>
          <p className="mt-1 max-w-sm text-[13px] text-[var(--text-muted)]">
            The page you&apos;re looking for doesn&apos;t exist or has been moved.
          </p>
        </div>
        <Button asChild variant="outline" className="border-[var(--border-default)]">
          <Link href="/dashboard">Go to dashboard</Link>
        </Button>
      </div>
    </div>
  );
}
