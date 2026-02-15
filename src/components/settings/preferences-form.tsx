"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";

const TIMEZONE_OPTIONS = [
  { value: "UTC", label: "UTC" },
  { value: "America/New_York", label: "New York (EST/EDT)" },
  { value: "America/Chicago", label: "Chicago (CST/CDT)" },
  { value: "Europe/London", label: "London (GMT/BST)" },
  { value: "Europe/Berlin", label: "Berlin (CET/CEST)" },
  { value: "Asia/Tokyo", label: "Tokyo (JST)" },
  { value: "Asia/Singapore", label: "Singapore (SGT)" },
  { value: "Australia/Sydney", label: "Sydney (AEST/AEDT)" },
] as const;

const CURRENCY_OPTIONS = [
  { value: "USD", label: "USD — US Dollar" },
  { value: "EUR", label: "EUR — Euro" },
  { value: "GBP", label: "GBP — British Pound" },
  { value: "JPY", label: "JPY — Japanese Yen" },
  { value: "AUD", label: "AUD — Australian Dollar" },
  { value: "CAD", label: "CAD — Canadian Dollar" },
  { value: "CHF", label: "CHF — Swiss Franc" },
  { value: "NZD", label: "NZD — New Zealand Dollar" },
] as const;

interface PreferencesFormProps {
  timezone: string;
  baseCurrency: string;
}

export function PreferencesForm({
  timezone: initialTimezone,
  baseCurrency: initialCurrency,
}: PreferencesFormProps) {
  const router = useRouter();
  const [timezone, setTimezone] = useState(initialTimezone);
  const [baseCurrency, setBaseCurrency] = useState(initialCurrency);
  const [loading, setLoading] = useState(false);

  const hasChanges =
    timezone !== initialTimezone || baseCurrency !== initialCurrency;

  async function handleSave() {
    setLoading(true);
    try {
      const res = await fetch("/api/settings/preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ timezone, baseCurrency }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to save preferences");
      }
      toast.success("Preferences saved");
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to save preferences"
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-2">
          <label className="text-[13px] font-medium text-[var(--text-secondary)]">
            Timezone
          </label>
          <Select value={timezone} onValueChange={setTimezone}>
            <SelectTrigger className="w-full border-[var(--border-default)] bg-[var(--bg-surface)] text-[13.5px] text-[var(--text-primary)]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="border-[var(--border-default)] bg-[var(--bg-card)]">
              {TIMEZONE_OPTIONS.map((opt) => (
                <SelectItem
                  key={opt.value}
                  value={opt.value}
                  className="text-[13.5px] text-[var(--text-primary)]"
                >
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <label className="text-[13px] font-medium text-[var(--text-secondary)]">
            Base Currency
          </label>
          <Select value={baseCurrency} onValueChange={setBaseCurrency}>
            <SelectTrigger className="w-full border-[var(--border-default)] bg-[var(--bg-surface)] text-[13.5px] text-[var(--text-primary)]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="border-[var(--border-default)] bg-[var(--bg-card)]">
              {CURRENCY_OPTIONS.map((opt) => (
                <SelectItem
                  key={opt.value}
                  value={opt.value}
                  className="text-[13.5px] text-[var(--text-primary)]"
                >
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Button
        onClick={handleSave}
        disabled={loading || !hasChanges}
        className="cursor-pointer rounded-lg bg-[var(--brand-primary)] text-[13px] font-semibold text-white transition-all duration-200 hover:bg-[var(--brand-primary-hover)] disabled:opacity-50"
      >
        {loading ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Saving...
          </>
        ) : (
          "Save Preferences"
        )}
      </Button>
    </div>
  );
}
