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
  Settings,
  Wallet,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { useUIStore } from "@/stores/ui-store";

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
    label: "Settings",
    href: "/settings",
    icon: Settings,
  },
];

function SessionIndicator() {
  // Determine active session based on current UTC hour
  const hour = new Date().getUTCHours();
  let session: { name: string; color: string };

  if (hour >= 0 && hour < 8) {
    session = { name: "Asian", color: "var(--session-asian)" };
  } else if (hour >= 8 && hour < 13) {
    session = { name: "London", color: "var(--session-london)" };
  } else if (hour >= 13 && hour < 16) {
    session = { name: "Overlap", color: "var(--session-overlap)" };
  } else if (hour >= 16 && hour < 21) {
    session = { name: "New York", color: "var(--session-newyork)" };
  } else {
    session = { name: "Off Hours", color: "var(--text-faint)" };
  }

  return (
    <div className="flex items-center gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-1.5">
      <span
        className="h-1.5 w-1.5 rounded-full animate-pulse-dot"
        style={{ backgroundColor: session.color }}
      />
      <span className="text-[10px] font-medium text-[var(--text-muted)]">
        Live:
      </span>
      <span
        className="text-[10px] font-semibold"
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
      <div className="flex h-12 items-center border-b border-[var(--border-default)] px-4">
        <Link href="/dashboard" className="flex cursor-pointer items-center gap-2.5">
          <div className="flex h-6 w-6 items-center justify-center rounded-md bg-[var(--brand-primary)]">
            <span className="text-[9px] font-extrabold tracking-tight text-white">N</span>
          </div>
          <span className="text-[14px] font-bold tracking-tight text-[var(--text-primary)]">
            Noktis
          </span>
        </Link>
      </div>

      {/* Session indicator */}
      <div className="px-3 pt-3 pb-1">
        <SessionIndicator />
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-0.5 px-3 py-3">
        {NAV_ITEMS.map((item) => {
          const isActive =
            pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "group relative flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-[13px] font-medium transition-all duration-150",
                isActive
                  ? "bg-[var(--brand-light)] text-[var(--brand-primary)]"
                  : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
              )}
            >
              {/* Active indicator line */}
              {isActive && (
                <div className="absolute left-0 top-1/2 h-4 w-[2px] -translate-y-1/2 rounded-r-full bg-[var(--brand-primary)]" />
              )}
              <item.icon
                className={cn(
                  "h-[15px] w-[15px] transition-colors duration-150",
                  isActive
                    ? "text-[var(--brand-primary)]"
                    : "text-[var(--text-muted)] group-hover:text-[var(--text-secondary)]"
                )}
              />
              {item.label}

              {/* Badge for AI Coach */}
              {item.label === "AI Coach" && (
                <span className="ml-auto flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--brand-primary)] px-1 text-[9px] font-bold text-white">
                  3
                </span>
              )}

              {/* Badge for Prop Firm alerts */}
              {item.label === "Prop Firm" && alertCount > 0 && (
                <span className="ml-auto flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--color-loss)] px-1 text-[9px] font-bold text-white">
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
              className="flex h-4 w-4 items-center justify-center rounded-full"
              style={{ backgroundColor: status.bg }}
            >
              <StatusIcon
                className="h-2.5 w-2.5"
                style={{ color: status.color }}
              />
            </span>
            <span className="text-[10.5px] font-medium text-[var(--text-muted)]">
              {status.label}
            </span>
          </div>
          <span className="text-[10px] text-[var(--text-faint)]">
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
      <aside className="hidden w-[220px] shrink-0 border-r border-[var(--border-default)] bg-[var(--bg-subtle)] lg:block">
        <SidebarContent alertCount={alertCount} complianceStatus={complianceStatus} />
      </aside>

      {/* Mobile sidebar (Sheet) */}
      <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
        <SheetContent side="left" className="w-[220px] p-0 [&>button]:hidden">
          <div className="relative">
            <Button
              variant="ghost"
              size="icon"
              className="absolute right-2 top-2.5 h-7 w-7 cursor-pointer"
              onClick={() => setSidebarOpen(false)}
            >
              <X className="h-3.5 w-3.5" />
            </Button>
            <SidebarContent alertCount={alertCount} complianceStatus={complianceStatus} />
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
