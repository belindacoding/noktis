import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { generateApiKey } from "@/lib/api-keys";
import {
  getApiKeysByUserId,
  createApiKey,
  countActiveKeysByUserId,
} from "@/db/queries/api-keys";

const MAX_KEYS_PER_USER = 5;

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

  const keys = await getApiKeysByUserId(user.id);

  return NextResponse.json({
    data: keys.map((k) => ({
      id: k.id,
      keyPrefix: k.keyPrefix,
      label: k.label,
      lastUsedAt: k.lastUsedAt,
      requestCount: k.requestCount,
      createdAt: k.createdAt,
    })),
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

  // Check key limit
  const activeCount = await countActiveKeysByUserId(user.id);
  if (activeCount >= MAX_KEYS_PER_USER) {
    return NextResponse.json(
      { error: `Maximum ${MAX_KEYS_PER_USER} active API keys allowed. Revoke an existing key first.` },
      { status: 400 }
    );
  }

  let body: { label?: string } = {};
  try {
    body = await req.json();
  } catch {
    // label is optional, default below
  }

  const label = body.label || `EA Sync Key ${activeCount + 1}`;
  const { rawKey, keyHash, keyPrefix } = generateApiKey();

  const key = await createApiKey({
    userId: user.id,
    keyHash,
    keyPrefix,
    label,
  });

  // Return raw key ONCE — it cannot be retrieved again
  return NextResponse.json(
    {
      data: {
        id: key.id,
        rawKey,
        keyPrefix,
        label: key.label,
        createdAt: key.createdAt,
      },
    },
    { status: 201 }
  );
}
