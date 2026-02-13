import { auth } from "@clerk/nextjs/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";
import { getAccountById } from "@/db/queries/accounts";
import { computeAccountCompliance } from "@/lib/utils/compliance";

export async function GET(request: NextRequest) {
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

  const accountId = request.nextUrl.searchParams.get("accountId");
  if (!accountId) {
    return NextResponse.json(
      { error: "accountId query parameter is required" },
      { status: 400 }
    );
  }

  const account = await getAccountById(accountId);
  if (!account || account.userId !== user.id) {
    return NextResponse.json({ error: "Account not found" }, { status: 404 });
  }

  if (
    account.accountType !== "prop_challenge" &&
    account.accountType !== "prop_funded"
  ) {
    return NextResponse.json(
      { error: "Account is not a prop firm account" },
      { status: 400 }
    );
  }

  const data = await computeAccountCompliance(account);

  return NextResponse.json({
    data,
    meta: { computedAt: new Date().toISOString() },
  });
}
