import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getInsightsByUserId, markAlertRead, dismissAlert } from "@/db/queries/insights";
import { generateWeeklyInsights, detectPatterns } from "@/lib/ai/insights-generator";
import { generateInsightsSchema, insightActionSchema } from "@/lib/validations/ai";
import { rateLimit } from "@/lib/redis";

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

  const insights = await getInsightsByUserId(user.id);
  return NextResponse.json({ data: insights });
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

  const parsed = generateInsightsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  // Rate limit: 3 insight generations per hour
  const { allowed, remaining } = await rateLimit(
    `insights:${user.id}`,
    3,
    60 * 60 * 1000
  );
  if (!allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Try again later.", remaining },
      { status: 429 }
    );
  }

  const { type, accountId } = parsed.data;

  try {
    const insights =
      type === "weekly"
        ? await generateWeeklyInsights(user.id, accountId)
        : await detectPatterns(user.id, accountId);

    return NextResponse.json({ data: insights }, { status: 201 });
  } catch (error) {
    console.error("Insight generation failed:", error);
    return NextResponse.json(
      { error: "Failed to generate insights. Please try again." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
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

  const parsed = insightActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { insightId, action } = parsed.data;

  const updated =
    action === "read"
      ? await markAlertRead(insightId, user.id)
      : await dismissAlert(insightId, user.id);

  if (!updated) {
    return NextResponse.json({ error: "Insight not found" }, { status: 404 });
  }

  return NextResponse.json({ data: updated });
}
