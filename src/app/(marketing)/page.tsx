import { Hero } from "@/components/marketing/hero";
import { Features } from "@/components/marketing/features";
import { PricingTable } from "@/components/marketing/pricing-table";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";

export default function LandingPage() {
  return (
    <>
      <Hero />
      <div id="features">
        <Features />
      </div>
      <PricingTable />

      {/* Final CTA */}
      <section className="relative px-4 pb-28 pt-12 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-lg text-center">
          <h2 className="text-[clamp(1.5rem,3vw,2rem)] font-bold tracking-tight text-[var(--text-primary)]">
            Ready to find your edge?
          </h2>
          <p className="mt-3 text-[14.5px] leading-relaxed text-[var(--text-secondary)]">
            Install the EA, connect your account, and let Noktis handle the rest.
          </p>
          <Link href="/sign-up" className="mt-8 inline-block">
            <Button className="h-11 cursor-pointer gap-2 rounded-lg bg-[var(--brand-primary)] px-8 text-[14px] font-semibold text-white shadow-[0_2px_8px_-2px_rgba(138,109,27,0.25)] transition-all duration-200 hover:bg-[var(--brand-primary-hover)] hover:shadow-[0_4px_16px_-2px_rgba(138,109,27,0.35)]">
              Get Started Free
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </section>
    </>
  );
}
