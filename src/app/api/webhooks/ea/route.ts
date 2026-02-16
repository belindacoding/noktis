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
  const accountNumber = rawTrades[0].accountNumber;
  const platform = rawTrades[0].platform ?? "mt4";
  let account = await db.query.accounts.findFirst({
    where: and(
      eq(accounts.userId, apiKey.userId),
      eq(accounts.accountNumber, accountNumber)
    ),
  });

  if (!account) {
    const [created] = await db
      .insert(accounts)
      .values({
        userId: apiKey.userId,
        name: `MT${platform === "mt5" ? "5" : "4"} Account ${accountNumber}`,
        accountType: "personal",
        platform,
        accountNumber,
        initialBalance: "0",
        currency: "USD",
      })
      .returning();
    account = created;
  }

  // 6. Enrich and insert trades
  let inserted = 0;
  let duplicates = 0;
  const errors: { ticket: number; error: string }[] = [];
  const accountInitialBalance = toNum(account.initialBalance);

  for (const rawTrade of rawTrades) {
    try {
      const enriched = enrichEaTrade(rawTrade, accountInitialBalance);

      const result = await db
        .insert(trades)
        .values({
          userId: apiKey.userId,
          accountId: account.id,
          ...enriched,
        })
        .onConflictDoNothing({
          target: [trades.accountId, trades.externalId],
        })
        .returning({ id: trades.id });

      if (result.length > 0) {
        inserted++;
      } else {
        duplicates++;
      }
    } catch (err) {
      errors.push({
        ticket: rawTrade.ticket,
        error: err instanceof Error ? err.message : "Unknown error",
      });
    }
  }

  // 7. Update API key usage stats
  await updateApiKeyUsage(keyHash);

  // 8. Fire-and-forget compliance check for prop firm accounts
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
