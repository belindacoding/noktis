import { NextResponse } from "next/server";
import { generateAlertsForAllUsers } from "@/lib/market/alert-generator";

export const maxDuration = 60;

export async function GET(request: Request) {
  // Verify cron secret
  const authHeader = request.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;

  if (!cronSecret) {
    return NextResponse.json(
      { error: "CRON_SECRET not configured" },
      { status: 500 }
    );
  }

  if (authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await generateAlertsForAllUsers();

    return NextResponse.json({
      data: result,
      meta: { timestamp: new Date().toISOString() },
    });
  } catch (error) {
    console.error("Market alerts cron error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
