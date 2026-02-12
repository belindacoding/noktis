"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { PROP_FIRM_PRESETS } from "@/lib/utils/prop-firm-rules";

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

interface FormData {
  name: string;
  accountType: string;
  broker: string;
  platform: string;
  accountNumber: string;
  initialBalance: string;
  currency: string;
  leverage: string;
  propFirm: string;
  propPhase: string;
  maxDailyLossPct: string;
  maxTotalLossPct: string;
  profitTargetPct: string;
  minTradingDays: string;
  maxTradingDays: string;
  challengeStartDate: string;
  allowWeekendHolding: boolean;
  allowNewsTrading: boolean;
  maxLotSize: string;
}

const initialFormData: FormData = {
  name: "",
  accountType: "personal",
  broker: "",
  platform: "",
  accountNumber: "",
  initialBalance: "",
  currency: "USD",
  leverage: "",
  propFirm: "",
  propPhase: "challenge",
  maxDailyLossPct: "",
  maxTotalLossPct: "",
  profitTargetPct: "",
  minTradingDays: "",
  maxTradingDays: "",
  challengeStartDate: "",
  allowWeekendHolding: true,
  allowNewsTrading: true,
  maxLotSize: "",
};

export function CreateAccountDialog() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState<FormData>(initialFormData);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const isPropType = form.accountType === "prop_challenge" || form.accountType === "prop_funded";

  const updateField = useCallback(
    (field: keyof FormData, value: string | boolean) => {
      setForm((prev) => ({ ...prev, [field]: value }));
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    },
    []
  );

  const handlePresetSelect = useCallback(
    (presetKey: string) => {
      const preset = PROP_FIRM_PRESETS[presetKey];
      if (!preset) return;

      setForm((prev) => ({
        ...prev,
        propFirm: preset.firmName,
        maxDailyLossPct: String(preset.maxDailyLossPct),
        maxTotalLossPct: String(preset.maxTotalLossPct),
        profitTargetPct: String(preset.profitTargetPct),
        minTradingDays: preset.minTradingDays != null ? String(preset.minTradingDays) : "",
        maxTradingDays: preset.maxTradingDays != null ? String(preset.maxTradingDays) : "",
        allowWeekendHolding: preset.allowWeekendHolding,
        allowNewsTrading: preset.allowNewsTrading,
      }));
    },
    []
  );

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!form.name.trim()) newErrors.name = "Name is required";
    if (!form.initialBalance || parseFloat(form.initialBalance) <= 0)
      newErrors.initialBalance = "Must be a positive number";
    return newErrors;
  };

  const handleSubmit = async () => {
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setLoading(true);
    try {
      const body: Record<string, unknown> = {
        name: form.name.trim(),
        accountType: form.accountType,
        initialBalance: parseFloat(form.initialBalance),
        currency: form.currency,
      };

      if (form.broker) body.broker = form.broker;
      if (form.platform) body.platform = form.platform;
      if (form.accountNumber) body.accountNumber = form.accountNumber;
      if (form.leverage) body.leverage = form.leverage;

      if (isPropType) {
        if (form.propFirm) body.propFirm = form.propFirm;
        if (form.propPhase) body.propPhase = form.propPhase;
        if (form.maxDailyLossPct) body.maxDailyLossPct = parseFloat(form.maxDailyLossPct);
        if (form.maxTotalLossPct) body.maxTotalLossPct = parseFloat(form.maxTotalLossPct);
        if (form.profitTargetPct) body.profitTargetPct = parseFloat(form.profitTargetPct);
        if (form.minTradingDays) body.minTradingDays = parseInt(form.minTradingDays);
        if (form.maxTradingDays) body.maxTradingDays = parseInt(form.maxTradingDays);
        if (form.challengeStartDate) body.challengeStartDate = form.challengeStartDate;
        body.allowWeekendHolding = form.allowWeekendHolding;
        body.allowNewsTrading = form.allowNewsTrading;
        if (form.maxLotSize) body.maxLotSize = parseFloat(form.maxLotSize);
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

      toast.success(`${form.name} created`);
      setOpen(false);
      setForm(initialFormData);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create account");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (!v) {
          setForm(initialFormData);
          setErrors({});
        }
      }}
    >
      <DialogTrigger asChild>
        <Button size="sm" className="gap-2">
          <Plus className="h-3.5 w-3.5" />
          Add Account
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto bg-[var(--bg-card)] border-[var(--border-default)] sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-[var(--text-primary)]">
            Add Trading Account
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Account basics */}
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <Label className="text-[11px] text-[var(--text-muted)]">
                Account Name *
              </Label>
              <Input
                value={form.name}
                onChange={(e) => updateField("name", e.target.value)}
                placeholder="e.g. FTMO Challenge #1"
                className="mt-1 border-[var(--border-default)] bg-[var(--bg-input)] text-[13px]"
              />
              {errors.name && (
                <p className="mt-1 text-[11px] text-[var(--color-loss)]">{errors.name}</p>
              )}
            </div>

            <div>
              <Label className="text-[11px] text-[var(--text-muted)]">
                Account Type
              </Label>
              <Select
                value={form.accountType}
                onValueChange={(v) => updateField("accountType", v)}
              >
                <SelectTrigger className="mt-1 border-[var(--border-default)] bg-[var(--bg-input)] text-[13px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="personal">Personal</SelectItem>
                  <SelectItem value="demo">Demo</SelectItem>
                  <SelectItem value="prop_challenge">Prop Challenge</SelectItem>
                  <SelectItem value="prop_funded">Prop Funded</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-[11px] text-[var(--text-muted)]">
                Broker
              </Label>
              <Input
                value={form.broker}
                onChange={(e) => updateField("broker", e.target.value)}
                placeholder="e.g. IC Markets"
                className="mt-1 border-[var(--border-default)] bg-[var(--bg-input)] text-[13px]"
              />
            </div>

            <div>
              <Label className="text-[11px] text-[var(--text-muted)]">
                Platform
              </Label>
              <Select
                value={form.platform}
                onValueChange={(v) => updateField("platform", v)}
              >
                <SelectTrigger className="mt-1 border-[var(--border-default)] bg-[var(--bg-input)] text-[13px]">
                  <SelectValue placeholder="Select" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="mt4">MT4</SelectItem>
                  <SelectItem value="mt5">MT5</SelectItem>
                  <SelectItem value="ctrader">cTrader</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-[11px] text-[var(--text-muted)]">
                Account Number
              </Label>
              <Input
                value={form.accountNumber}
                onChange={(e) => updateField("accountNumber", e.target.value)}
                placeholder="Optional"
                className="mt-1 border-[var(--border-default)] bg-[var(--bg-input)] text-[13px]"
              />
            </div>

            <div>
              <Label className="text-[11px] text-[var(--text-muted)]">
                Initial Balance *
              </Label>
              <Input
                type="number"
                step="0.01"
                value={form.initialBalance}
                onChange={(e) => updateField("initialBalance", e.target.value)}
                placeholder="10000.00"
                className="mt-1 border-[var(--border-default)] bg-[var(--bg-input)] text-[13px]"
              />
              {errors.initialBalance && (
                <p className="mt-1 text-[11px] text-[var(--color-loss)]">
                  {errors.initialBalance}
                </p>
              )}
            </div>

            <div>
              <Label className="text-[11px] text-[var(--text-muted)]">
                Currency
              </Label>
              <Select
                value={form.currency}
                onValueChange={(v) => updateField("currency", v)}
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

            <div>
              <Label className="text-[11px] text-[var(--text-muted)]">
                Leverage
              </Label>
              <Input
                value={form.leverage}
                onChange={(e) => updateField("leverage", e.target.value)}
                placeholder="e.g. 1:100"
                className="mt-1 border-[var(--border-default)] bg-[var(--bg-input)] text-[13px]"
              />
            </div>
          </div>

          {/* Prop firm section */}
          {isPropType && (
            <>
              <div className="border-t border-[var(--border-default)] pt-4">
                <p className="mb-3 text-[10px] font-semibold uppercase tracking-widest text-[var(--text-faint)]">
                  Prop Firm Rules
                </p>

                <div className="mb-3">
                  <Label className="text-[11px] text-[var(--text-muted)]">
                    Load Preset
                  </Label>
                  <Select onValueChange={handlePresetSelect}>
                    <SelectTrigger className="mt-1 border-[var(--border-default)] bg-[var(--bg-input)] text-[13px]">
                      <SelectValue placeholder="Select a prop firm preset..." />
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

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="text-[11px] text-[var(--text-muted)]">
                      Prop Firm
                    </Label>
                    <Input
                      value={form.propFirm}
                      onChange={(e) => updateField("propFirm", e.target.value)}
                      placeholder="e.g. FTMO"
                      className="mt-1 border-[var(--border-default)] bg-[var(--bg-input)] text-[13px]"
                    />
                  </div>

                  <div>
                    <Label className="text-[11px] text-[var(--text-muted)]">
                      Phase
                    </Label>
                    <Select
                      value={form.propPhase}
                      onValueChange={(v) => updateField("propPhase", v)}
                    >
                      <SelectTrigger className="mt-1 border-[var(--border-default)] bg-[var(--bg-input)] text-[13px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="challenge">Challenge</SelectItem>
                        <SelectItem value="verification">Verification</SelectItem>
                        <SelectItem value="funded">Funded</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label className="text-[11px] text-[var(--text-muted)]">
                      Max Daily Loss %
                    </Label>
                    <Input
                      type="number"
                      step="0.1"
                      value={form.maxDailyLossPct}
                      onChange={(e) => updateField("maxDailyLossPct", e.target.value)}
                      placeholder="5"
                      className="mt-1 border-[var(--border-default)] bg-[var(--bg-input)] text-[13px]"
                    />
                  </div>

                  <div>
                    <Label className="text-[11px] text-[var(--text-muted)]">
                      Max Total Loss %
                    </Label>
                    <Input
                      type="number"
                      step="0.1"
                      value={form.maxTotalLossPct}
                      onChange={(e) => updateField("maxTotalLossPct", e.target.value)}
                      placeholder="10"
                      className="mt-1 border-[var(--border-default)] bg-[var(--bg-input)] text-[13px]"
                    />
                  </div>

                  <div>
                    <Label className="text-[11px] text-[var(--text-muted)]">
                      Profit Target %
                    </Label>
                    <Input
                      type="number"
                      step="0.1"
                      value={form.profitTargetPct}
                      onChange={(e) => updateField("profitTargetPct", e.target.value)}
                      placeholder="10"
                      className="mt-1 border-[var(--border-default)] bg-[var(--bg-input)] text-[13px]"
                    />
                  </div>

                  <div>
                    <Label className="text-[11px] text-[var(--text-muted)]">
                      Min Trading Days
                    </Label>
                    <Input
                      type="number"
                      value={form.minTradingDays}
                      onChange={(e) => updateField("minTradingDays", e.target.value)}
                      placeholder="4"
                      className="mt-1 border-[var(--border-default)] bg-[var(--bg-input)] text-[13px]"
                    />
                  </div>

                  <div>
                    <Label className="text-[11px] text-[var(--text-muted)]">
                      Max Trading Days
                    </Label>
                    <Input
                      type="number"
                      value={form.maxTradingDays}
                      onChange={(e) => updateField("maxTradingDays", e.target.value)}
                      placeholder="No limit"
                      className="mt-1 border-[var(--border-default)] bg-[var(--bg-input)] text-[13px]"
                    />
                  </div>

                  <div>
                    <Label className="text-[11px] text-[var(--text-muted)]">
                      Start Date
                    </Label>
                    <Input
                      type="date"
                      value={form.challengeStartDate}
                      onChange={(e) => updateField("challengeStartDate", e.target.value)}
                      className="mt-1 border-[var(--border-default)] bg-[var(--bg-input)] text-[13px]"
                    />
                  </div>

                  <div>
                    <Label className="text-[11px] text-[var(--text-muted)]">
                      Max Lot Size
                    </Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={form.maxLotSize}
                      onChange={(e) => updateField("maxLotSize", e.target.value)}
                      placeholder="No limit"
                      className="mt-1 border-[var(--border-default)] bg-[var(--bg-input)] text-[13px]"
                    />
                  </div>
                </div>

                <div className="mt-3 flex gap-4">
                  <label className="flex items-center gap-2 text-[12px] text-[var(--text-secondary)]">
                    <input
                      type="checkbox"
                      checked={form.allowWeekendHolding}
                      onChange={(e) =>
                        updateField("allowWeekendHolding", e.target.checked)
                      }
                      className="accent-[var(--brand-primary)]"
                    />
                    Weekend Holding
                  </label>
                  <label className="flex items-center gap-2 text-[12px] text-[var(--text-secondary)]">
                    <input
                      type="checkbox"
                      checked={form.allowNewsTrading}
                      onChange={(e) =>
                        updateField("allowNewsTrading", e.target.checked)
                      }
                      className="accent-[var(--brand-primary)]"
                    />
                    News Trading
                  </label>
                </div>
              </div>
            </>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button
            variant="outline"
            onClick={() => setOpen(false)}
            disabled={loading}
            className="border-[var(--border-default)]"
          >
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={loading}>
            {loading ? "Creating..." : "Create Account"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
