import { PricingTable } from "@/components/marketing/pricing-table";

export default function PricingPage() {
  return (
    <div className="py-12">
      <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
        <h1 className="text-4xl font-bold tracking-tight text-[var(--text-primary)]">
          Pricing
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-lg text-[var(--text-secondary)]">
          Choose the plan that fits your trading style. Start free, upgrade
          anytime.
        </p>
      </div>
      <PricingTable />
    </div>
  );
}
