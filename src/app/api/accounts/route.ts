import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getAccountsByUserId, createAccount } from "@/db/queries/accounts";
import { createAccountWithPropFirmSchema } from "@/lib/validations/account";

export async function GET() {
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

  const accounts = await getAccountsByUserId(user.id);

  return NextResponse.json({ data: accounts });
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

  const parsed = createAccountWithPropFirmSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const initialBalance = data.initialBalance;

  // Auto-calculate loss/target amounts from percentages
  const maxDailyLossAmount = data.maxDailyLossPct
    ? initialBalance * (data.maxDailyLossPct / 100)
    : undefined;
  const maxTotalLossAmount = data.maxTotalLossPct
    ? initialBalance * (data.maxTotalLossPct / 100)
    : undefined;
  const profitTargetAmount = data.profitTargetPct
    ? initialBalance * (data.profitTargetPct / 100)
    : undefined;

  const account = await createAccount({
    userId: user.id,
    name: data.name,
    accountType: data.accountType,
    broker: data.broker ?? null,
    platform: data.platform ?? null,
    accountNumber: data.accountNumber ?? null,
    initialBalance: String(initialBalance),
    currentBalance: String(initialBalance),
    currency: data.currency ?? "USD",
    leverage: data.leverage ?? null,
    propFirm: data.propFirm ?? null,
    propPhase: data.propPhase ?? null,
    maxDailyLossPct: data.maxDailyLossPct != null ? String(data.maxDailyLossPct) : null,
    maxDailyLossAmount: maxDailyLossAmount != null ? String(maxDailyLossAmount.toFixed(2)) : null,
    maxTotalLossPct: data.maxTotalLossPct != null ? String(data.maxTotalLossPct) : null,
    maxTotalLossAmount: maxTotalLossAmount != null ? String(maxTotalLossAmount.toFixed(2)) : null,
    profitTargetPct: data.profitTargetPct != null ? String(data.profitTargetPct) : null,
    profitTargetAmount: profitTargetAmount != null ? String(profitTargetAmount.toFixed(2)) : null,
    minTradingDays: data.minTradingDays ?? null,
    maxTradingDays: data.maxTradingDays ?? null,
    challengeStartDate: data.challengeStartDate ?? null,
    allowWeekendHolding: data.allowWeekendHolding ?? true,
    allowNewsTrading: data.allowNewsTrading ?? true,
    maxLotSize: data.maxLotSize != null ? String(data.maxLotSize) : null,
  });

  return NextResponse.json({ data: account }, { status: 201 });
}
