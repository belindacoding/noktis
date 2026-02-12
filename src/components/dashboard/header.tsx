"use client";

import { Menu, User, Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AccountSwitcher } from "./account-switcher";
import { useUIStore } from "@/stores/ui-store";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { ThemeToggle } from "@/components/theme-toggle";

// Only load Clerk's UserButton when the key is available
// NEXT_PUBLIC_ vars are inlined at build/dev time by Next.js
const hasClerk = !!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;

let ClerkUserButton: React.ComponentType<{
  appearance?: { elements?: Record<string, string> };
}> | null = null;

if (hasClerk) {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const clerk = require("@clerk/nextjs");
  ClerkUserButton = clerk.UserButton;
}

function UserAvatar() {
  if (ClerkUserButton) {
    return (
      <ClerkUserButton appearance={{ elements: { avatarBox: "h-7 w-7" } }} />
    );
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <div className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-[var(--border-default)] bg-[var(--bg-subtle)] transition-colors duration-150 hover:border-[var(--brand-border)]">
          <User className="h-3.5 w-3.5 text-[var(--text-muted)]" />
        </div>
      </TooltipTrigger>
      <TooltipContent side="bottom">
        <p className="text-xs">Profile</p>
      </TooltipContent>
    </Tooltip>
  );
}

function SessionTimeBadge() {
  const now = new Date();
  const utcHours = now.getUTCHours().toString().padStart(2, "0");
  const utcMins = now.getUTCMinutes().toString().padStart(2, "0");

  return (
    <div className="hidden items-center gap-1.5 rounded-md border border-[var(--border-subtle)] px-2 py-1 sm:flex">
      <span className="text-[10px] font-medium text-[var(--text-faint)]">UTC</span>
      <span className="text-[11px] font-semibold tabular-nums text-[var(--text-secondary)]">
        {utcHours}:{utcMins}
      </span>
    </div>
  );
}

interface HeaderProps {
  title?: string;
  accounts?: { id: string; name: string; accountType: string }[];
}

export function Header({ title, accounts = [] }: HeaderProps) {
  const toggleSidebar = useUIStore((s) => s.toggleSidebar);

  return (
    <header className="flex h-12 items-center justify-between border-b border-[var(--border-default)] bg-[var(--bg-card)] px-4 lg:px-5">
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7 cursor-pointer lg:hidden"
          onClick={toggleSidebar}
        >
          <Menu className="h-4 w-4" />
        </Button>
        {title && (
          <h1 className="text-[14.5px] font-semibold text-[var(--text-primary)]">
            {title}
          </h1>
        )}
      </div>

      <div className="flex items-center gap-2">
        <SessionTimeBadge />
        <AccountSwitcher accounts={accounts} />

        {/* Notification bell */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="relative h-7 w-7 cursor-pointer"
            >
              <Bell className="h-3.5 w-3.5 text-[var(--text-muted)]" />
              {/* Unread dot */}
              <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-[var(--color-loss)]" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom">
            <p className="text-xs">Notifications</p>
          </TooltipContent>
        </Tooltip>

        <ThemeToggle />
        <div className="mx-1 h-5 w-px bg-[var(--border-subtle)]" />
        <UserAvatar />
      </div>
    </header>
  );
}
