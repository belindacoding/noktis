"use client";

import { useState, useCallback } from "react";
import { Check, Key, Download, Puzzle, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { PROP_FIRM_PRESETS } from "@/lib/utils/prop-firm-rules";

const TOTAL_STEPS = 4;

const TIMEZONE_OPTIONS = [
  { value: "UTC", label: "UTC" },
  { value: "America/New_York", label: "America/New_York (EST)" },
  { value: "America/Chicago", label: "America/Chicago (CST)" },
  { value: "Europe/London", label: "Europe/London (GMT)" },
  { value: "Europe/Berlin", label: "Europe/Berlin (CET)" },
  { value: "Asia/Tokyo", label: "Asia/Tokyo (JST)" },
  { value: "Asia/Singapore", label: "Asia/Singapore (SGT)" },
  { value: "Australia/Sydney", label: "Australia/Sydney (AEST)" },
];

const CURRENCY_OPTIONS = [
  "USD",
  "EUR",
  "GBP",
  "JPY",
  "AUD",
  "CAD",
  "CHF",
  "NZD",
];

const PROP_FIRM_OPTIONS = [
  { value: "ftmo_challenge", label: "FTMO – Challenge" },
  { value: "ftmo_verification", label: "FTMO – Verification" },
  { value: "ftmo_funded", label: "FTMO – Funded" },
  { value: "mff_evaluation", label: "MyFundedFX – Evaluation" },
  { value: "mff_verification", label: "MyFundedFX – Verification" },
  { value: "tft_challenge", label: "The Funded Trader – Challenge" },
  { value: "e8_challenge", label: "E8 Funding – E8 Track" },
  { value: "funded_next_evaluation", label: "FundedNext – Evaluation" },
];

interface OnboardingWizardProps {
  userId: string;
  userName: string | null;
  timezone: string;
  baseCurrency: string;
}

export function OnboardingWizard({
  userName,
  timezone: initialTimezone,
  baseCurrency: initialCurrency,
}: OnboardingWizardProps) {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);

  // Step 1 state
  const [timezone, setTimezone] = useState(initialTimezone);
  const [baseCurrency, setBaseCurrency] = useState(initialCurrency);

  // Step 2 state
  const [accountName, setAccountName] = useState("");
  const [accountType, setAccountType] = useState("personal");
  const [initialBalance, setInitialBalance] = useState("");
  const [accountCurrency, setAccountCurrency] = useState("USD");
  const [propPreset, setPropPreset] = useState("");
  const [accountErrors, setAccountErrors] = useState<Record<string, string>>(
    {}
  );

  const isPropType =
    accountType === "prop_challenge" || accountType === "prop_funded";

  const handlePresetSelect = useCallback((presetKey: string) => {
    setPropPreset(presetKey);
  }, []);

  // Step 1: Save preferences
  const handleSavePreferences = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/onboarding/preferences", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ timezone, baseCurrency }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to save preferences");
      }
      setStep(2);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to save preferences"
      );
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Create account
  const handleCreateAccount = async () => {
    const errors: Record<string, string> = {};
    if (!accountName.trim()) errors.name = "Name is required";
    if (!initialBalance || parseFloat(initialBalance) <= 0)
      errors.balance = "Must be a positive number";
    if (Object.keys(errors).length > 0) {
      setAccountErrors(errors);
      return;
    }

    setLoading(true);
    try {
      const body: Record<string, unknown> = {
        name: accountName.trim(),
        accountType,
        initialBalance: parseFloat(initialBalance),
        currency: accountCurrency,
      };

      // Apply prop firm preset if selected
      if (isPropType && propPreset) {
        const preset = PROP_FIRM_PRESETS[propPreset];
        if (preset) {
          body.propFirm = preset.firmName;
          body.propPhase = accountType === "prop_funded" ? "funded" : "challenge";
          body.maxDailyLossPct = preset.maxDailyLossPct;
          body.maxTotalLossPct = preset.maxTotalLossPct;
          body.profitTargetPct = preset.profitTargetPct;
          if (preset.minTradingDays != null)
            body.minTradingDays = preset.minTradingDays;
          if (preset.maxTradingDays != null)
            body.maxTradingDays = preset.maxTradingDays;
          body.allowWeekendHolding = preset.allowWeekendHolding;
          body.allowNewsTrading = preset.allowNewsTrading;
        }
      }

      const res = await fetch("/api/accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to create account");
      }

      toast.success(`${accountName} created`);
      setStep(3);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to create account"
      );
    } finally {
      setLoading(false);
    }
  };

  // Step 4: Complete onboarding
  const handleComplete = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/onboarding/complete", { method: "POST" });
      if (!res.ok) {
        throw new Error("Failed to complete onboarding");
      }
      window.location.href = "/dashboard";
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to complete onboarding"
      );
      setLoading(false);
    }
  };

  // EA setup: complete onboarding then redirect to settings
  const handleEaSetup = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/onboarding/complete", { method: "POST" });
      if (!res.ok) {
        throw new Error("Failed to complete onboarding");
      }
      window.location.href = "/settings/ea-sync";
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to complete onboarding"
      );
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Progress indicator */}
      <div className="flex gap-2">
        {Array.from({ length: TOTAL_STEPS }, (_, i) => (
          <div
            key={i}
            className={`h-1 flex-1 rounded-full transition-colors ${
              i + 1 <= step
                ? "bg-[var(--brand-primary)]"
                : "bg-[var(--border-default)]"
            }`}
          />
        ))}
      </div>

      {/* Step 1 — Welcome & Preferences */}
      {step === 1 && (
        <div className="space-y-6">
          <div>
            <h1 className="text-[22px] font-bold tracking-tight text-[var(--text-primary)]">
              Welcome to Noktis
              {userName ? `, ${userName.split(" ")[0]}` : ""}
            </h1>
            <p className="mt-1 text-[13.5px] text-[var(--text-muted)]">
              Let&apos;s set up your preferences to get started.
            </p>
          </div>

          <div className="space-y-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5">
            <div>
              <Label className="text-[11px] text-[var(--text-muted)]">
                Timezone
              </Label>
              <Select value={timezone} onValueChange={setTimezone}>
                <SelectTrigger className="mt-1 border-[var(--border-default)] bg-[var(--bg-input)] text-[13px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TIMEZONE_OPTIONS.map((tz) => (
                    <SelectItem key={tz.value} value={tz.value}>
                      {tz.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-[11px] text-[var(--text-muted)]">
                Base Currency
              </Label>
              <Select value={baseCurrency} onValueChange={setBaseCurrency}>
                <SelectTrigger className="mt-1 border-[var(--border-default)] bg-[var(--bg-input)] text-[13px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CURRENCY_OPTIONS.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <Button onClick={handleSavePreferences} disabled={loading}>
            {loading ? "Saving..." : "Next"}
            {!loading && <ArrowRight className="ml-2 h-3.5 w-3.5" />}
          </Button>
        </div>
      )}

      {/* Step 2 — Create First Account */}
      {step === 2 && (
        <div className="space-y-6">
          <div>
            <h1 className="text-[22px] font-bold tracking-tight text-[var(--text-primary)]">
              Create Your First Account
            </h1>
            <p className="mt-1 text-[13.5px] text-[var(--text-muted)]">
              Add a trading account to start tracking your performance.
            </p>
          </div>

          <div className="space-y-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5">
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <Label className="text-[11px] text-[var(--text-muted)]">
                  Account Name *
                </Label>
                <Input
                  value={accountName}
                  onChange={(e) => {
                    setAccountName(e.target.value);
                    setAccountErrors((p) => {
                      const n = { ...p };
                      delete n.name;
                      return n;
                    });
                  }}
                  placeholder="e.g. FTMO Challenge #1"
                  className="mt-1 border-[var(--border-default)] bg-[var(--bg-input)] text-[13px]"
                />
                {accountErrors.name && (
                  <p className="mt-1 text-[11px] text-[var(--color-loss)]">
                    {accountErrors.name}
                  </p>
                )}
              </div>

              <div>
                <Label className="text-[11px] text-[var(--text-muted)]">
                  Account Type
                </Label>
                <Select value={accountType} onValueChange={setAccountType}>
                  <SelectTrigger className="mt-1 border-[var(--border-default)] bg-[var(--bg-input)] text-[13px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="personal">Personal</SelectItem>
                    <SelectItem value="demo">Demo</SelectItem>
                    <SelectItem value="prop_challenge">
                      Prop Challenge
                    </SelectItem>
                    <SelectItem value="prop_funded">Prop Funded</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-[11px] text-[var(--text-muted)]">
                  Initial Balance *
                </Label>
                <Input
                  type="number"
                  step="0.01"
                  value={initialBalance}
                  onChange={(e) => {
                    setInitialBalance(e.target.value);
                    setAccountErrors((p) => {
                      const n = { ...p };
                      delete n.balance;
                      return n;
                    });
                  }}
                  placeholder="10000.00"
                  className="mt-1 border-[var(--border-default)] bg-[var(--bg-input)] text-[13px]"
                />
                {accountErrors.balance && (
                  <p className="mt-1 text-[11px] text-[var(--color-loss)]">
                    {accountErrors.balance}
                  </p>
                )}
              </div>

              <div>
                <Label className="text-[11px] text-[var(--text-muted)]">
                  Currency
                </Label>
                <Select
                  value={accountCurrency}
                  onValueChange={setAccountCurrency}
                >
                  <SelectTrigger className="mt-1 border-[var(--border-default)] bg-[var(--bg-input)] text-[13px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="USD">USD</SelectItem>
                    <SelectItem value="EUR">EUR</SelectItem>
                    <SelectItem value="GBP">GBP</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {isPropType && (
                <div>
                  <Label className="text-[11px] text-[var(--text-muted)]">
                    Prop Firm Preset
                  </Label>
                  <Select
                    value={propPreset}
                    onValueChange={handlePresetSelect}
                  >
                    <SelectTrigger className="mt-1 border-[var(--border-default)] bg-[var(--bg-input)] text-[13px]">
                      <SelectValue placeholder="Select preset..." />
                    </SelectTrigger>
                    <SelectContent>
                      {PROP_FIRM_OPTIONS.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Button onClick={handleCreateAccount} disabled={loading}>
              {loading ? "Creating..." : "Create Account"}
            </Button>
            <button
              type="button"
              onClick={() => setStep(3)}
              className="text-[13px] text-[var(--text-muted)] hover:text-[var(--text-secondary)] transition-colors"
            >
              Skip for now
            </button>
          </div>
        </div>
      )}

      {/* Step 3 — Connect EA */}
      {step === 3 && (
        <div className="space-y-6">
          <div>
            <h1 className="text-[22px] font-bold tracking-tight text-[var(--text-primary)]">
              Connect Your EA
            </h1>
            <p className="mt-1 text-[13.5px] text-[var(--text-muted)]">
              Auto-sync trades from MetaTrader with our Expert Advisor.
            </p>
          </div>

          <div className="space-y-3">
            {[
              {
                icon: Key,
                title: "Generate an API Key",
                description:
                  "Go to Settings and create a secure API key for your EA.",
              },
              {
                icon: Download,
                title: "Download the EA",
                description:
                  "Download the Noktis EA for MT4 or MT5 from Settings.",
              },
              {
                icon: Puzzle,
                title: "Attach to Any Chart",
                description:
                  "Drag the EA onto any chart in MetaTrader. It will sync all trades automatically.",
              },
            ].map((item, i) => (
              <div
                key={i}
                className="flex gap-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4"
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--brand-light)]">
                  <item.icon className="h-4 w-4 text-[var(--brand-primary)]" />
                </div>
                <div>
                  <p className="text-[13.5px] font-semibold text-[var(--text-primary)]">
                    {i + 1}. {item.title}
                  </p>
                  <p className="mt-0.5 text-[12.5px] text-[var(--text-muted)]">
                    {item.description}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <Button onClick={handleEaSetup} disabled={loading}>
              {loading ? "Setting up..." : "Set up EA now"}
            </Button>
            <button
              type="button"
              onClick={() => setStep(4)}
              className="text-[13px] text-[var(--text-muted)] hover:text-[var(--text-secondary)] transition-colors"
            >
              I&apos;ll do this later
            </button>
          </div>
        </div>
      )}

      {/* Step 4 — All Done */}
      {step === 4 && (
        <div className="space-y-6 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[var(--brand-light)]">
            <Check className="h-8 w-8 text-[var(--brand-primary)]" />
          </div>

          <div>
            <h1 className="text-[22px] font-bold tracking-tight text-[var(--text-primary)]">
              You&apos;re all set!
            </h1>
            <p className="mt-1 text-[13.5px] text-[var(--text-muted)]">
              Your account is ready. Start tracking your trades and level up
              your trading.
            </p>
          </div>

          <Button onClick={handleComplete} disabled={loading}>
            {loading ? "Finishing..." : "Go to Dashboard"}
            {!loading && <ArrowRight className="ml-2 h-3.5 w-3.5" />}
          </Button>
        </div>
      )}
    </div>
  );
}
