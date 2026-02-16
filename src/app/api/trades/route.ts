import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getFilteredTrades, createTrade } from "@/db/queries/trades";
import { getAccountById } from "@/db/queries/accounts";
import { createTradeSchema } from "@/lib/validations/trade";
import {
  calculatePips,
  detectSession,
  getDayOfWeek,
  calculateDuration,
  calculateRMultiple,
  normalizeSymbol,
} from "@/lib/utils/forex";
import { toNum } from "@/lib/utils/analytics";

export async function GET(req: Request) {
  const { userId: clerkId } = await auth();
  if (!clerkId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await db.query.users.findFirst({
    where: eq(users.clerkId, clerkId),
  });
  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const url = new URL(req.url);
  const filters = {
    accountId: url.searchParams.get("accountId") || undefined,
    symbol: url.searchParams.get("symbol") || undefined,
    session: url.searchParams.get("session") || undefined,
    direction: url.searchParams.get("direction") || undefined,
    status: url.searchParams.get("status") || undefined,
    sortBy: url.searchParams.get("sortBy") || undefined,
    sortDir: (url.searchParams.get("sortDir") as "asc" | "desc") || undefined,
    page: url.searchParams.get("page")
      ? parseInt(url.searchParams.get("page")!)
      : undefined,
    pageSize: url.searchParams.get("pageSize")
      ? parseInt(url.searchParams.get("pageSize")!)
      : undefined,
  };

  const { trades, total } = await getFilteredTrades(user.id, filters);

  const page = filters.page || 1;
  const pageSize = filters.pageSize || 20;

  return NextResponse.json({
    data: trades,
    meta: {
      page,
      pageSize,
      total,
      totalPages: Math.ceil(total / pageSize),
    },
  });
}

export async function POST(req: Request) {
  const { userId: clerkId } = await auth();
  if (!clerkId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await db.query.users.findFirst({
    where: eq(users.clerkId, clerkId),
  });
  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = createTradeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;

  // Verify account ownership
  const account = await getAccountById(data.accountId);
  if (!account || account.userId !== user.id) {
    return NextResponse.json(
      { error: "Account not found" },
      { status: 404 }
    );
  }

  // Enrich trade data
  const symbol = normalizeSymbol(data.symbol);
  const openedAt = new Date(data.openedAt);
  const closedAt = data.closedAt ? new Date(data.closedAt) : null;

  let pips: number | undefined;
  let durationMins: number | undefined;
  let rMultiple: number | null = null;
  let status = data.status || "open";

  if (data.exitPrice && closedAt) {
    pips = calculatePips(symbol, data.entryPrice, data.exitPrice, data.direction);
    durationMins = calculateDuration(openedAt, closedAt);
    status = "closed";

    if (data.stopLoss) {
      rMultiple = calculateRMultiple({
        entryPrice: data.entryPrice,
        exitPrice: data.exitPrice,
        stopLoss: data.stopLoss,
        direction: data.direction,
      });
    }
  }

  const session = detectSession(openedAt);
  const dayOfWeek = getDayOfWeek(openedAt);

  // Compute profitLossPct if profitLoss is provided
  let profitLossPct: string | null = null;
  if (data.profitLoss != null) {
    const accountInitialBalance = toNum(account.initialBalance);
    if (accountInitialBalance > 0) {
      profitLossPct = ((data.profitLoss / accountInitialBalance) * 100).toFixed(4);
    }
  }

  const trade = await createTrade({
    userId: user.id,
    accountId: data.accountId,
    symbol,
    direction: data.direction,
    lotSize: String(data.lotSize),
    entryPrice: String(data.entryPrice),
    exitPrice: data.exitPrice ? String(data.exitPrice) : null,
    stopLoss: data.stopLoss ? String(data.stopLoss) : null,
    takeProfit: data.takeProfit ? String(data.takeProfit) : null,
    openedAt,
    closedAt,
    status,
    pips: pips != null ? String(pips.toFixed(2)) : null,
    profitLoss: data.profitLoss != null ? String(data.profitLoss.toFixed(2)) : null,
    profitLossPct,
    commission: data.commission != null ? String(data.commission.toFixed(2)) : "0",
    swap: data.swap != null ? String(data.swap.toFixed(2)) : "0",
    durationMins: durationMins ?? null,
    rMultiple: rMultiple != null ? String(rMultiple) : null,
    session,
    dayOfWeek,
    setupTags: data.setupTags ?? null,
    emotionTag: data.emotionTag ?? null,
    confidence: data.confidence ?? null,
    notesBefore: data.notesBefore ?? null,
    notesAfter: data.notesAfter ?? null,
    isPlanned: data.isPlanned ?? false,
    ruleFollowed: data.ruleFollowed ?? null,
    importSource: "manual",
  });

  return NextResponse.json({ data: trade }, { status: 201 });
}
