import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";

function Navbar() {
  return (
    <header className="sticky top-0 z-50 border-b border-[var(--border-default)] bg-[var(--bg-page)]/90 backdrop-blur-sm">
      <div className="mx-auto flex h-12 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5 cursor-pointer">
          <div className="flex h-6 w-6 items-center justify-center rounded-md bg-[var(--brand-primary)]">
            <span className="text-[9px] font-extrabold tracking-tight text-white">FE</span>
          </div>
          <span className="text-[14px] font-bold tracking-tight text-[var(--text-primary)]">
            ForexEdge
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {[
            { label: "Features", href: "/#features" },
            { label: "Pricing", href: "/pricing" },
          ].map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="cursor-pointer rounded-md px-3 py-1.5 text-[13px] font-medium text-[var(--text-secondary)] transition-colors duration-150 hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link href="/sign-in">
            <Button
              variant="ghost"
              size="sm"
              className="h-8 cursor-pointer rounded-md px-3 text-[13px] font-medium text-[var(--text-secondary)] transition-colors duration-150 hover:text-[var(--text-primary)]"
            >
              Sign In
            </Button>
          </Link>
          <Link href="/sign-up">
            <Button
              size="sm"
              className="h-8 cursor-pointer rounded-md bg-[var(--brand-primary)] px-4 text-[12.5px] font-semibold text-white transition-all duration-200 hover:bg-[var(--brand-primary-hover)]"
            >
              Get Started
              <ArrowRight className="ml-1 h-3 w-3" />
            </Button>
          </Link>
        </div>
      </div>
    </header>
  );
}

function Footer() {
  return (
    <footer className="border-t border-[var(--border-default)] bg-[var(--bg-card)]">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-8 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="flex h-6 w-6 items-center justify-center rounded-md bg-[var(--brand-primary)]">
                <span className="text-[9px] font-extrabold tracking-tight text-white">FE</span>
              </div>
              <span className="text-[14px] font-bold tracking-tight text-[var(--text-primary)]">
                ForexEdge
              </span>
            </div>
            <p className="mt-2 max-w-xs text-[12.5px] leading-relaxed text-[var(--text-muted)]">
              The forex-first trading journal and AI coach. Built for prop firm traders who are serious about finding their edge.
            </p>
          </div>

          <div className="flex gap-12">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-widest text-[var(--text-faint)]">
                Product
              </p>
              <div className="mt-3 flex flex-col gap-2">
                {["Features", "Pricing"].map((item) => (
                  <Link
                    key={item}
                    href={item === "Pricing" ? "/pricing" : "/#features"}
                    className="cursor-pointer text-[13px] text-[var(--text-secondary)] transition-colors duration-150 hover:text-[var(--text-primary)]"
                  >
                    {item}
                  </Link>
                ))}
              </div>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-widest text-[var(--text-faint)]">
                Supported
              </p>
              <div className="mt-3 flex flex-col gap-2">
                {["FTMO", "MyFundedFX", "E8 Funding", "FundedNext"].map((firm) => (
                  <span key={firm} className="text-[13px] text-[var(--text-muted)]">
                    {firm}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10 border-t border-[var(--border-subtle)] pt-6 text-[11.5px] text-[var(--text-faint)]">
          &copy; {new Date().getFullYear()} ForexEdge. All rights reserved.
        </div>
      </div>
    </footer>
  );
}

export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[var(--bg-page)]">
      <Navbar />
      {children}
      <Footer />
    </div>
  );
}
