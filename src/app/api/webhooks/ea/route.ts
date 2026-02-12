import { NextResponse } from "next/server";
import { db } from "@/db";
import { trades, accounts } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { hashApiKey } from "@/lib/api-keys";
import { rateLimit } from "@/lib/redis";
import { getApiKeyByHash, updateApiKeyUsage } from "@/db/queries/api-keys";
import { eaWebhookPayloadSchema } from "@/lib/validations/ea-trade";
import { enrichEaTrade } from "@/lib/utils/trade-enrichment";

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

  // 5. Match account by accountNumber
  const accountNumber = rawTrades[0].accountNumber;
  const account = await db.query.accounts.findFirst({
    where: and(
      eq(accounts.userId, apiKey.userId),
      eq(accounts.accountNumber, accountNumber)
    ),
  });

  if (!account) {
    return NextResponse.json(
      {
        error: `No account found with number "${accountNumber}". Create the account in ForexEdge first.`,
      },
      { status: 404 }
    );
  }

  // 6. Enrich and insert trades
  let inserted = 0;
  let duplicates = 0;
  const errors: { ticket: number; error: string }[] = [];

  for (const rawTrade of rawTrades) {
    try {
      const enriched = enrichEaTrade(rawTrade);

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
