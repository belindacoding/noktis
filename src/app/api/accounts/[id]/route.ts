import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import {
  getAccountById,
  updateAccount,
  deleteAccount,
} from "@/db/queries/accounts";
import { updateAccountSchema } from "@/lib/validations/account";

async function getUser() {
  const { userId: clerkId } = await auth();
  if (!clerkId) return null;
  const user = await db.query.users.findFirst({
    where: eq(users.clerkId, clerkId),
  });
  return user;
}

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const account = await getAccountById(id);

  if (!account || account.userId !== user.id) {
    return NextResponse.json({ error: "Account not found" }, { status: 404 });
  }

  return NextResponse.json({ data: account });
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const existing = await getAccountById(id);
  if (!existing || existing.userId !== user.id) {
    return NextResponse.json({ error: "Account not found" }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = updateAccountSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const updateData: Record<string, unknown> = {};

  if (data.name) updateData.name = data.name;
  if (data.accountType) updateData.accountType = data.accountType;
  if (data.broker !== undefined) updateData.broker = data.broker;
  if (data.platform !== undefined) updateData.platform = data.platform;
  if (data.accountNumber !== undefined)
    updateData.accountNumber = data.accountNumber;
  if (data.initialBalance != null)
    updateData.initialBalance = String(data.initialBalance);
  if (data.currency) updateData.currency = data.currency;
  if (data.leverage !== undefined) updateData.leverage = data.leverage;
  if (data.propFirm !== undefined) updateData.propFirm = data.propFirm;
  if (data.propPhase !== undefined) updateData.propPhase = data.propPhase;
  if (data.maxDailyLossPct !== undefined)
    updateData.maxDailyLossPct =
      data.maxDailyLossPct != null ? String(data.maxDailyLossPct) : null;
  if (data.maxTotalLossPct !== undefined)
    updateData.maxTotalLossPct =
      data.maxTotalLossPct != null ? String(data.maxTotalLossPct) : null;
  if (data.profitTargetPct !== undefined)
    updateData.profitTargetPct =
      data.profitTargetPct != null ? String(data.profitTargetPct) : null;
  if (data.minTradingDays !== undefined)
    updateData.minTradingDays = data.minTradingDays;
  if (data.maxTradingDays !== undefined)
    updateData.maxTradingDays = data.maxTradingDays;
  if (data.challengeStartDate !== undefined)
    updateData.challengeStartDate = data.challengeStartDate;
  if (data.allowWeekendHolding !== undefined)
    updateData.allowWeekendHolding = data.allowWeekendHolding;
  if (data.allowNewsTrading !== undefined)
    updateData.allowNewsTrading = data.allowNewsTrading;
  if (data.maxLotSize !== undefined)
    updateData.maxLotSize =
      data.maxLotSize != null ? String(data.maxLotSize) : null;

  const updated = await updateAccount(id, user.id, updateData);

  if (!updated) {
    return NextResponse.json({ error: "Account not found" }, { status: 404 });
  }

  return NextResponse.json({ data: updated });
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const deleted = await deleteAccount(id, user.id);

  if (!deleted) {
    return NextResponse.json({ error: "Account not found" }, { status: 404 });
  }

  return NextResponse.json({ data: { id: deleted.id, deleted: true } });
}
