"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  ArrowLeftRight,
  BarChart3,
  ShieldCheck,
  ShieldAlert,
  ShieldX,
  Bot,
  BookOpen,
  Cable,
  Settings,
  Wallet,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { useUIStore } from "@/stores/ui-store";
import { detectSession } from "@/lib/utils/forex";

const NAV_ITEMS = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    label: "Trades",
    href: "/trades",
    icon: ArrowLeftRight,
  },
  {
    label: "Accounts",
    href: "/accounts",
    icon: Wallet,
  },
  {
    label: "Analytics",
    href: "/analytics",
    icon: BarChart3,
  },
  {
    label: "Prop Firm",
    href: "/prop-firm",
    icon: ShieldCheck,
  },
  {
    label: "AI Coach",
    href: "/ai-coach",
    icon: Bot,
  },
  {
    label: "Journal",
    href: "/journal",
    icon: BookOpen,
  },
  {
    label: "EA Sync",
    href: "/settings/ea-sync",
    icon: Cable,
  },
  {
    label: "Settings",
    href: "/settings",
    icon: Settings,
  },
];

const SESSION_MAP: Record<string, { name: string; color: string }> = {
  asian: { name: "Asian", color: "var(--session-asian)" },
  london_open: { name: "London", color: "var(--session-london)" },
  london: { name: "London", color: "var(--session-london)" },
  overlap: { name: "Overlap", color: "var(--session-overlap)" },
  new_york: { name: "New York", color: "var(--session-newyork)" },
  off_hours: { name: "Off Hours", color: "var(--text-muted)" },
};

function SessionIndicator() {
  const now = new Date();
  const utcDay = now.getUTCDay();
  const utcHour = now.getUTCHours();
  const isWeekend =
    (utcDay === 5 && utcHour >= 21) ||
    utcDay === 6 ||
    (utcDay === 0 && utcHour < 21);

  const sessionKey = detectSession(now);
  const session = isWeekend
    ? { name: "Market Closed", color: "var(--text-muted)" }
    : SESSION_MAP[sessionKey] ?? SESSION_MAP.off_hours;

  return (
    <div className="flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2">
      <span
        className={cn("h-2 w-2 rounded-full", !isWeekend && "animate-pulse-dot")}
        style={{ backgroundColor: session.color }}
      />
      <span className="text-[11px] font-medium text-[var(--text-muted)]">
        {isWeekend ? "Closed:" : "Live:"}
      </span>
      <span
        className="text-[11px] font-semibold"
        style={{ color: session.color }}
      >
        {session.name}
      </span>
    </div>
  );
}

interface SidebarContentProps {
  alertCount?: number;
  complianceStatus?: "compliant" | "at_risk" | "breached";
}

function SidebarContent({ alertCount = 0, complianceStatus = "compliant" }: SidebarContentProps) {
  const pathname = usePathname();

  const statusConfig = {
    compliant: {
      icon: ShieldCheck,
      label: "Compliant",
      bg: "var(--color-profit-bg)",
      color: "var(--color-profit)",
    },
    at_risk: {
      icon: ShieldAlert,
      label: "At Risk",
      bg: "var(--color-warning-bg)",
      color: "var(--color-warning)",
    },
    breached: {
      icon: ShieldX,
      label: "Breached",
      bg: "var(--color-loss-bg)",
      color: "var(--color-loss)",
    },
  } as const;

  const status = statusConfig[complianceStatus];
  const StatusIcon = status.icon;

  return (
    <div className="flex h-full flex-col">
      {/* Logo */}
      <div className="flex h-14 items-center border-b border-[var(--border-default)] px-5">
        <Link href="/dashboard" className="flex cursor-pointer items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[var(--brand-primary)]">
            <span className="text-[11px] font-extrabold tracking-tight text-white">N</span>
          </div>
          <span className="text-[15px] font-bold tracking-tight text-[var(--text-primary)]">
            Noktis
          </span>
        </Link>
      </div>

      {/* Session indicator */}
      <div className="px-3 pt-3 pb-1">
        <SessionIndicator />
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 px-3 py-3">
        {NAV_ITEMS.map((item) => {
          const isActive =
            pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "group relative flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-[13.5px] font-medium transition-all duration-150",
                isActive
                  ? "bg-[var(--brand-light)] text-[var(--brand-primary)]"
                  : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
              )}
            >
              {/* Active indicator line */}
              {isActive && (
                <div className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-[var(--brand-primary)]" />
              )}
              <item.icon
                className={cn(
                  "h-[18px] w-[18px] transition-colors duration-150",
                  isActive
                    ? "text-[var(--brand-primary)]"
                    : "text-[var(--text-muted)] group-hover:text-[var(--text-secondary)]"
                )}
              />
              {item.label}

              {/* Badge for AI Coach */}
              {item.label === "AI Coach" && (
                <span className="ml-auto flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[var(--brand-primary)] px-1 text-[10px] font-bold text-white">
                  3
                </span>
              )}

              {/* Badge for Prop Firm alerts */}
              {item.label === "Prop Firm" && alertCount > 0 && (
                <span className="ml-auto flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[var(--color-loss)] px-1 text-[10px] font-bold text-white">
                  {alertCount > 9 ? "9+" : alertCount}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Footer — Quick compliance status */}
      <div className="border-t border-[var(--border-default)] px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span
              className="flex h-5 w-5 items-center justify-center rounded-full"
              style={{ backgroundColor: status.bg }}
            >
              <StatusIcon
                className="h-3 w-3"
                style={{ color: status.color }}
              />
            </span>
            <span className="text-[11px] font-medium text-[var(--text-muted)]">
              {status.label}
            </span>
          </div>
          <span className="text-[10px] text-[var(--text-muted)]">
            v0.1.0
          </span>
        </div>
      </div>
    </div>
  );
}

interface SidebarProps {
  alertCount?: number;
  complianceStatus?: "compliant" | "at_risk" | "breached";
}

export function Sidebar({ alertCount, complianceStatus }: SidebarProps) {
  const { sidebarOpen, setSidebarOpen } = useUIStore();

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden w-[240px] shrink-0 border-r border-[var(--border-default)] bg-[var(--bg-subtle)] lg:block">
        <SidebarContent alertCount={alertCount} complianceStatus={complianceStatus} />
      </aside>

      {/* Mobile sidebar (Sheet) */}
      <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
        <SheetContent side="left" className="w-[240px] p-0 [&>button]:hidden">
          <div className="relative">
            <Button
              variant="ghost"
              size="icon"
              className="absolute right-2 top-2.5 h-8 w-8 cursor-pointer"
              onClick={() => setSidebarOpen(false)}
            >
              <X className="h-4 w-4" />
            </Button>
            <SidebarContent alertCount={alertCount} complianceStatus={complianceStatus} />
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
