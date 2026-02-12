import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { revokeApiKey } from "@/db/queries/api-keys";

export async function DELETE(
  _req: Request,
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

  const { id } = await params;
  const revoked = await revokeApiKey(id, user.id);

  if (!revoked) {
    return NextResponse.json(
      { error: "API key not found or already revoked" },
      { status: 404 }
    );
  }

  return NextResponse.json({ data: { id: revoked.id, revoked: true } });
}
