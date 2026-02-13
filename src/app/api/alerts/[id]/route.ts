import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { dismissAlert, markAlertRead } from "@/db/queries/insights";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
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

  const { id: alertId } = await params;

  let body: { isRead?: boolean; isDismissed?: boolean };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  let updated;

  if (body.isDismissed) {
    updated = await dismissAlert(alertId, user.id);
  } else if (body.isRead) {
    updated = await markAlertRead(alertId, user.id);
  } else {
    return NextResponse.json(
      { error: "Provide isRead or isDismissed" },
      { status: 400 }
    );
  }

  if (!updated) {
    return NextResponse.json(
      { error: "Alert not found or not owned by user" },
      { status: 404 }
    );
  }

  return NextResponse.json({ data: updated });
}
