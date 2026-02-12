import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getTradeById, updateTrade, deleteTrade } from "@/db/queries/trades";
import { updateTradeSchema } from "@/lib/validations/trade";
import {
  calculatePips,
  detectSession,
  getDayOfWeek,
  calculateDuration,
  calculateRMultiple,
  normalizeSymbol,
} from "@/lib/utils/forex";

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
  const trade = await getTradeById(id);

  if (!trade || trade.userId !== user.id) {
    return NextResponse.json({ error: "Trade not found" }, { status: 404 });
  }

  return NextResponse.json({ data: trade });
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
  const existing = await getTradeById(id);
  if (!existing || existing.userId !== user.id) {
    return NextResponse.json({ error: "Trade not found" }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = updateTradeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;

  // Re-enrich if prices changed
  const entryPrice = data.entryPrice ?? Number(existing.entryPrice);
  const exitPrice = data.exitPrice ?? (existing.exitPrice ? Number(existing.exitPrice) : undefined);
  const direction = data.direction ?? (existing.direction as "long" | "short");
  const symbol = data.symbol ? normalizeSymbol(data.symbol) : existing.symbol;
  const openedAt = data.openedAt ? new Date(data.openedAt) : new Date(existing.openedAt);
  const closedAt = data.closedAt
    ? new Date(data.closedAt)
    : existing.closedAt
      ? new Date(existing.closedAt)
      : null;
  const stopLoss = data.stopLoss ?? (existing.stopLoss ? Number(existing.stopLoss) : undefined);

  const updateData: Record<string, unknown> = {};

  if (data.symbol) updateData.symbol = symbol;
  if (data.direction) updateData.direction = data.direction;
  if (data.lotSize != null) updateData.lotSize = String(data.lotSize);
  if (data.entryPrice != null) updateData.entryPrice = String(data.entryPrice);
  if (data.exitPrice != null) updateData.exitPrice = String(data.exitPrice);
  if (data.stopLoss != null) updateData.stopLoss = String(data.stopLoss);
  if (data.takeProfit != null) updateData.takeProfit = String(data.takeProfit);
  if (data.openedAt) updateData.openedAt = openedAt;
  if (data.closedAt) updateData.closedAt = closedAt;
  if (data.status) updateData.status = data.status;
  if (data.setupTags !== undefined) updateData.setupTags = data.setupTags;
  if (data.emotionTag !== undefined) updateData.emotionTag = data.emotionTag;
  if (data.confidence !== undefined) updateData.confidence = data.confidence;
  if (data.notesBefore !== undefined) updateData.notesBefore = data.notesBefore;
  if (data.notesAfter !== undefined) updateData.notesAfter = data.notesAfter;
  if (data.isPlanned !== undefined) updateData.isPlanned = data.isPlanned;
  if (data.ruleFollowed !== undefined) updateData.ruleFollowed = data.ruleFollowed;

  // Re-calculate enrichments
  if (exitPrice && closedAt) {
    updateData.pips = String(
      calculatePips(symbol, entryPrice, exitPrice, direction).toFixed(2)
    );
    updateData.durationMins = calculateDuration(openedAt, closedAt);
    if (stopLoss) {
      const rMult = calculateRMultiple({
        entryPrice,
        exitPrice,
        stopLoss,
        direction,
      });
      updateData.rMultiple = rMult != null ? String(rMult) : null;
    }
  }

  updateData.session = detectSession(openedAt);
  updateData.dayOfWeek = getDayOfWeek(openedAt);

  const updated = await updateTrade(id, user.id, updateData);

  if (!updated) {
    return NextResponse.json({ error: "Trade not found" }, { status: 404 });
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
  const deleted = await deleteTrade(id, user.id);

  if (!deleted) {
    return NextResponse.json({ error: "Trade not found" }, { status: 404 });
  }

  return NextResponse.json({ data: { id: deleted.id, deleted: true } });
}
