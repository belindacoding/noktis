import { NextResponse } from "next/server";
import { db } from "@/db";
import { trades, accounts, users } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { hashApiKey } from "@/lib/api-keys";
import { rateLimit } from "@/lib/redis";
import { getApiKeyByHash, updateApiKeyUsage } from "@/db/queries/api-keys";
import { eaWebhookPayloadSchema } from "@/lib/validations/ea-trade";
import { enrichEaTrade } from "@/lib/utils/trade-enrichment";
import { toNum } from "@/lib/utils/analytics";
import { computeAccountCompliance } from "@/lib/utils/compliance";
import { createComplianceAlert } from "@/db/queries/insights";
import { sendComplianceEmail } from "@/lib/utils/compliance-email";
import type { InferSelectModel } from "drizzle-orm";

// GET handler for connection test — EA pings this on startup
export async function GET(req: Request) {
  const authHeader = req.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return NextResponse.json(
      { error: "Missing or invalid Authorization header" },
      { status: 401 }
    );
  }

  const rawKey = authHeader.slice(7);
  const keyHash = hashApiKey(rawKey);
  const apiKey = await getApiKeyByHash(keyHash);

  if (!apiKey) {
    return NextResponse.json(
      { error: "Invalid API key" },
      { status: 401 }
    );
  }

  return NextResponse.json({ status: "ok", message: "Connected to Noktis" });
}

export async function POST(req: Request) {
  // 1. Auth: Extract Bearer token
  const authHeader = req.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return NextResponse.json(
      { error: "Missing or invalid Authorization header" },
      { status: 401 }
    );
  }

  const rawKey = authHeader.slice(7);
  const keyHash = hashApiKey(rawKey);

  // 2. Validate API key
  const apiKey = await getApiKeyByHash(keyHash);
  if (!apiKey) {
    return NextResponse.json(
      { error: "Invalid API key" },
      { status: 401 }
    );
  }

  // 3. Rate limit: 60 requests per minute per user
  const { allowed, remaining, resetMs } = await rateLimit(
    `ea_webhook:${apiKey.userId}`,
    60,
    60_000
  );

  if (!allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Try again later." },
      { status: 429, headers: { "Retry-After": String(Math.ceil(resetMs / 1000)) } }
    );
  }

  // 4. Parse and validate body
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body" },
      { status: 400 }
    );
  }

  const parsed = eaWebhookPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.issues },
      { status: 400 }
    );
  }

  const { trades: rawTrades } = parsed.data;

  // 5. Match account by accountNumber — auto-create if not found
  const firstTrade = rawTrades[0];
  const accountNumber = firstTrade.accountNumber;
  const platform = firstTrade.platform ?? "mt4";
  const brokerRaw = firstTrade.broker ?? "";
  const accountBalance = firstTrade.accountBalance;
  const accountCurrency = firstTrade.accountCurrency ?? "USD";

  let account = await db.query.accounts.findFirst({
    where: and(
      eq(accounts.userId, apiKey.userId),
      eq(accounts.accountNumber, accountNumber)
    ),
  });

  // Detect prop firm from broker name (check both EA payload and existing DB value)
  const brokerForDetection = brokerRaw || account?.broker || "";
  const brokerLower = brokerForDetection.toLowerCase();
  const propFirmMap: Record<string, { propFirm: string; label: string }> = {
    ftmo: { propFirm: "ftmo", label: "FTMO" },
    myfundedfx: { propFirm: "mff", label: "MyFundedFX" },
    "funded trader": { propFirm: "tft", label: "The Funded Trader" },
    "e8 funding": { propFirm: "e8", label: "E8 Funding" },
    e8markets: { propFirm: "e8", label: "E8 Funding" },
    fundednext: { propFirm: "funded_next", label: "FundedNext" },
  };

  let detectedFirm: { propFirm: string; label: string } | null = null;
  for (const [key, value] of Object.entries(propFirmMap)) {
    if (brokerLower.includes(key)) {
      detectedFirm = value;
      break;
    }
  }

  if (!account) {
    const isPropFirm = detectedFirm !== null;
    const balanceStr = accountBalance ? accountBalance.toFixed(2) : "0";
    const accountName = detectedFirm
      ? `${detectedFirm.label} ${accountNumber}`
      : `MT${platform === "mt5" ? "5" : "4"} Account ${accountNumber}`;

    const [created] = await db
      .insert(accounts)
      .values({
        userId: apiKey.userId,
        name: accountName,
        accountType: isPropFirm ? "prop_challenge" : "personal",
        platform,
        accountNumber,
        broker: brokerRaw || null,
        initialBalance: balanceStr,
        currentBalance: balanceStr,
        currency: accountCurrency,
        ...(detectedFirm && {
          propFirm: detectedFirm.propFirm,
          propPhase: "challenge",
          maxDailyLossPct: "5",
          maxTotalLossPct: "10",
          profitTargetPct: "10",
          minTradingDays: 4,
        }),
      })
      .returning();
    account = created;
  } else {
    // Update existing account: fix balance, type, and prop firm if needed
    const needsBalanceUpdate = toNum(account.initialBalance) === 0 && accountBalance && accountBalance > 0;
    const needsTypeUpdate = account.accountType === "personal" && detectedFirm !== null;

    if (needsBalanceUpdate || needsTypeUpdate) {
      const balanceStr = accountBalance ? accountBalance.toFixed(2) : undefined;
      const [updated] = await db
        .update(accounts)
        .set({
          ...(needsBalanceUpdate && {
            initialBalance: balanceStr,
            currentBalance: balanceStr,
            currency: accountCurrency,
          }),
          broker: brokerRaw || account.broker,
          ...(needsTypeUpdate && detectedFirm && {
            name: `${detectedFirm.label} ${accountNumber}`,
            accountType: "prop_challenge",
            propFirm: detectedFirm.propFirm,
            propPhase: "challenge",
            maxDailyLossPct: "5",
            maxTotalLossPct: "10",
            profitTargetPct: "10",
            minTradingDays: 4,
          }),
          updatedAt: new Date(),
        })
        .where(eq(accounts.id, account.id))
        .returning();
      account = updated;
    }
  }

  // 6. Enrich and upsert trades
  let inserted = 0;
  let updated = 0;
  let duplicates = 0;
  const errors: { ticket: number; error: string }[] = [];
  const accountInitialBalance = toNum(account.initialBalance);

  for (const rawTrade of rawTrades) {
    try {
      const enriched = enrichEaTrade(rawTrade, accountInitialBalance);

      if (enriched.status === "open") {
        // Open trades: upsert — insert new or update P&L / prices
        const result = await db
          .insert(trades)
          .values({
            userId: apiKey.userId,
            accountId: account.id,
            ...enriched,
          })
          .onConflictDoUpdate({
            target: [trades.accountId, trades.externalId],
            set: {
              profitLoss: enriched.profitLoss,
              profitLossPct: enriched.profitLossPct,
              commission: enriched.commission,
              swap: enriched.swap,
              stopLoss: enriched.stopLoss,
              takeProfit: enriched.takeProfit,
              updatedAt: new Date(),
            },
          })
          .returning({ id: trades.id });

        if (result.length > 0) {
          updated++;
        }
      } else {
        // Closed trades: upsert — update if previously open, skip if already closed
        const result = await db
          .insert(trades)
          .values({
            userId: apiKey.userId,
            accountId: account.id,
            ...enriched,
          })
          .onConflictDoUpdate({
            target: [trades.accountId, trades.externalId],
            set: {
              exitPrice: enriched.exitPrice,
              closedAt: enriched.closedAt,
              durationMins: enriched.durationMins,
              pips: enriched.pips,
              profitLoss: enriched.profitLoss,
              profitLossPct: enriched.profitLossPct,
              commission: enriched.commission,
              swap: enriched.swap,
              rMultiple: enriched.rMultiple,
              status: "closed",
              updatedAt: new Date(),
            },
          })
          .returning({ id: trades.id });

        if (result.length > 0) {
          inserted++;
        } else {
          duplicates++;
        }
      }
    } catch (err) {
      errors.push({
        ticket: rawTrade.ticket,
        error: err instanceof Error ? err.message : "Unknown error",
      });
    }
  }

  // 7. Update account's currentBalance from live EA data
  if (accountBalance && accountBalance > 0) {
    await db
      .update(accounts)
      .set({
        currentBalance: accountBalance.toFixed(2),
        updatedAt: new Date(),
      })
      .where(eq(accounts.id, account.id));
  }

  // 8. Update API key usage stats
  await updateApiKeyUsage(keyHash);

  // 9. Fire-and-forget compliance check for prop firm accounts
  if (
    inserted > 0 &&
    (account.accountType === "prop_challenge" ||
      account.accountType === "prop_funded")
  ) {
    checkComplianceAfterSync(account, apiKey.userId).catch(() => {});
  }

  return NextResponse.json(
    {
      data: {
        processed: rawTrades.length,
        inserted,
        updated,
        duplicates,
        errors,
      },
      meta: {
        accountId: account.id,
        remaining,
      },
    },
    { status: 200 }
  );
}

/**
 * Run compliance check after EA trade sync.
 * Creates alerts for any violations and sends emails for critical ones.
 * Wrapped in try/catch — must never fail the webhook response.
 */
async function checkComplianceAfterSync(
  account: InferSelectModel<typeof accounts>,
  userId: string
) {
  try {
    const result = await computeAccountCompliance(account);

    if (result.compliance.alerts.length === 0) return;

    // Get user email for critical alert emails
    const user = await db.query.users.findFirst({
      where: eq(users.id, userId),
    });

    for (const alert of result.compliance.alerts) {
      const inserted = await createComplianceAlert(userId, account.id, {
        alertType: alert.type,
        severity: alert.severity,
        message: alert.message,
        metrics: {
          dailyLossUsedPct: result.compliance.dailyLossUsedPct,
          totalLossUsedPct: result.compliance.totalLossUsedPct,
          profitTargetReachedPct: result.compliance.profitTargetReachedPct,
          todayPnl: result.todayPnl,
          currentBalance: result.currentBalance,
        },
      });

      if (alert.severity === "critical" && user?.email && inserted) {
        await sendComplianceEmail(
          user.email,
          user.name,
          {
            alertId: inserted.id,
            severity: alert.severity,
            message: alert.message,
            alertType: alert.type,
          },
          {
            id: account.id,
            name: account.name,
            propFirm: account.propFirm,
          }
        );
      }
    }
  } catch (err) {
    console.error("[ea-webhook] Compliance check failed:", err);
  }
}
