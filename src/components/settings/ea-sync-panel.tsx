"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Key,
  Copy,
  Check,
  Trash2,
  Download,
  Plus,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface ApiKeyData {
  id: string;
  keyPrefix: string;
  label: string;
  lastUsedAt: string | null;
  requestCount: number;
  createdAt: string;
}

interface NewKeyData {
  id: string;
  rawKey: string;
  keyPrefix: string;
  label: string;
}

export function EaSyncPanel() {
  const [keys, setKeys] = useState<ApiKeyData[]>([]);
  const [newKey, setNewKey] = useState<NewKeyData | null>(null);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchKeys = useCallback(async () => {
    try {
      const res = await fetch("/api/api-keys");
      if (!res.ok) throw new Error("Failed to load API keys");
      const json = await res.json();
      setKeys(json.data);
    } catch {
      setError("Failed to load API keys");
    }
  }, []);

  useEffect(() => {
    fetchKeys();
  }, [fetchKeys]);

  async function generateKey() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/api-keys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label: `EA Sync Key` }),
      });
      if (!res.ok) {
        const json = await res.json();
        throw new Error(json.error || "Failed to generate key");
      }
      const json = await res.json();
      setNewKey(json.data);
      fetchKeys();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate key");
    } finally {
      setLoading(false);
    }
  }

  async function revokeKey(id: string) {
    try {
      const res = await fetch(`/api/api-keys/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to revoke key");
      setKeys((prev) => prev.filter((k) => k.id !== id));
    } catch {
      setError("Failed to revoke key");
    }
  }

  function copyToClipboard(text: string) {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="space-y-6">
      {/* Step 1: API Key */}
      <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--brand-light)]">
            <span className="text-xs font-bold text-[var(--brand-primary)]">1</span>
          </div>
          <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">
            Generate API Key
          </h2>
        </div>

        <p className="text-[13px] text-[var(--text-muted)] mb-4">
          Create an API key to authenticate your MetaTrader EA with ForexEdge.
          The key is shown once — copy it immediately.
        </p>

        {error && (
          <div className="flex items-center gap-2 rounded-lg border border-[var(--color-loss-border)] bg-[var(--color-loss-bg)] px-3 py-2 mb-4">
            <AlertCircle className="h-3.5 w-3.5 text-[var(--color-loss)]" />
            <span className="text-[12px] text-[var(--color-loss)]">{error}</span>
          </div>
        )}

        {newKey && (
          <div className="rounded-lg border border-[var(--brand-primary)] bg-[var(--brand-light)] p-4 mb-4">
            <p className="text-[11px] font-semibold text-[var(--brand-primary)] uppercase tracking-wide mb-2">
              Your new API key (copy now — shown once only)
            </p>
            <div className="flex items-center gap-2">
              <code className="flex-1 rounded-md bg-[var(--bg-page)] border border-[var(--border-default)] px-3 py-2 text-[12px] font-mono text-[var(--text-primary)] break-all">
                {newKey.rawKey}
              </code>
              <Button
                variant="outline"
                size="sm"
                onClick={() => copyToClipboard(newKey.rawKey)}
                className="shrink-0 cursor-pointer"
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-[var(--color-profit)]" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
              </Button>
            </div>
          </div>
        )}

        <Button
          onClick={generateKey}
          disabled={loading}
          className="cursor-pointer"
          size="sm"
        >
          {loading ? (
            <RefreshCw className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Plus className="h-3.5 w-3.5" />
          )}
          Generate New Key
        </Button>
      </div>

      {/* Step 2: Download EA */}
      <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--brand-light)]">
            <span className="text-xs font-bold text-[var(--brand-primary)]">2</span>
          </div>
          <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">
            Download Expert Advisor
          </h2>
        </div>

        <p className="text-[13px] text-[var(--text-muted)] mb-4">
          Download the ForexEdge EA for your MetaTrader platform and place it in
          your Experts folder.
        </p>

        <div className="flex flex-wrap gap-3">
          <a href="/ea/ForexEdge_Sync_MT4.mq4" download>
            <Button variant="outline" size="sm" className="cursor-pointer">
              <Download className="h-3.5 w-3.5" />
              MT4 Expert Advisor (.mq4)
            </Button>
          </a>
          <a href="/ea/ForexEdge_Sync_MT5.mq5" download>
            <Button variant="outline" size="sm" className="cursor-pointer">
              <Download className="h-3.5 w-3.5" />
              MT5 Expert Advisor (.mq5)
            </Button>
          </a>
        </div>
      </div>

      {/* Step 3: Setup Instructions */}
      <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--brand-light)]">
            <span className="text-xs font-bold text-[var(--brand-primary)]">3</span>
          </div>
          <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">
            Setup Instructions
          </h2>
        </div>

        <ol className="space-y-3 text-[13px] text-[var(--text-secondary)]">
          <li className="flex gap-2">
            <span className="shrink-0 font-semibold text-[var(--text-primary)]">1.</span>
            <span>
              Copy the downloaded <code className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[12px]">.mq4</code> or{" "}
              <code className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[12px]">.mq5</code> file to your
              MetaTrader <code className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[12px]">MQL4/Experts</code> or{" "}
              <code className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[12px]">MQL5/Experts</code> folder.
            </span>
          </li>
          <li className="flex gap-2">
            <span className="shrink-0 font-semibold text-[var(--text-primary)]">2.</span>
            <span>
              Compile the EA in MetaEditor (press F7 or double-click the file).
            </span>
          </li>
          <li className="flex gap-2">
            <span className="shrink-0 font-semibold text-[var(--text-primary)]">3.</span>
            <span>
              In MetaTrader, go to <strong>Tools &rarr; Options &rarr; Expert Advisors</strong> and enable
              {" "}<strong>&ldquo;Allow WebRequest for listed URL&rdquo;</strong>. Add your ForexEdge URL.
            </span>
          </li>
          <li className="flex gap-2">
            <span className="shrink-0 font-semibold text-[var(--text-primary)]">4.</span>
            <span>
              Drag the EA onto any chart. Paste your API key into the{" "}
              <code className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[12px]">ApiKey</code> input and set your
              {" "}<code className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[12px]">ServerUrl</code> to your ForexEdge URL.
            </span>
          </li>
          <li className="flex gap-2">
            <span className="shrink-0 font-semibold text-[var(--text-primary)]">5.</span>
            <span>
              The EA will automatically sync closed trades every 5 seconds. Check the Experts tab for status messages.
            </span>
          </li>
        </ol>
      </div>

      {/* Active Keys Table */}
      {keys.length > 0 && (
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6">
          <h2 className="text-[15px] font-semibold text-[var(--text-primary)] mb-4 flex items-center gap-2">
            <Key className="h-4 w-4 text-[var(--text-muted)]" />
            Active API Keys
          </h2>

          <div className="overflow-x-auto">
            <table className="w-full text-[13px]">
              <thead>
                <tr className="border-b border-[var(--border-default)]">
                  <th className="pb-2 text-left font-medium text-[var(--text-muted)] text-[11px] uppercase tracking-wide">
                    Key Prefix
                  </th>
                  <th className="pb-2 text-left font-medium text-[var(--text-muted)] text-[11px] uppercase tracking-wide">
                    Label
                  </th>
                  <th className="pb-2 text-left font-medium text-[var(--text-muted)] text-[11px] uppercase tracking-wide">
                    Last Used
                  </th>
                  <th className="pb-2 text-right font-medium text-[var(--text-muted)] text-[11px] uppercase tracking-wide">
                    Requests
                  </th>
                  <th className="pb-2 text-right font-medium text-[var(--text-muted)] text-[11px] uppercase tracking-wide">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {keys.map((key) => (
                  <tr
                    key={key.id}
                    className="border-b border-[var(--border-subtle)]"
                  >
                    <td className="py-3">
                      <code className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[12px] font-mono">
                        {key.keyPrefix}...
                      </code>
                    </td>
                    <td className="py-3 text-[var(--text-secondary)]">
                      {key.label}
                    </td>
                    <td className="py-3 text-[var(--text-muted)]">
                      {key.lastUsedAt
                        ? new Date(key.lastUsedAt).toLocaleDateString()
                        : "Never"}
                    </td>
                    <td className="py-3 text-right tabular-nums text-[var(--text-secondary)]">
                      {key.requestCount.toLocaleString()}
                    </td>
                    <td className="py-3 text-right">
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => revokeKey(key.id)}
                        className="cursor-pointer text-[var(--text-muted)] hover:text-[var(--color-loss)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
