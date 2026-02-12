import { db } from "@/db";
import { apiKeys } from "@/db/schema";
import { eq, and, sql } from "drizzle-orm";

export async function getApiKeysByUserId(userId: string) {
  return db.query.apiKeys.findMany({
    where: and(eq(apiKeys.userId, userId), eq(apiKeys.isRevoked, false)),
    orderBy: (apiKeys, { desc }) => [desc(apiKeys.createdAt)],
  });
}

export async function getApiKeyByHash(keyHash: string) {
  return db.query.apiKeys.findFirst({
    where: and(eq(apiKeys.keyHash, keyHash), eq(apiKeys.isRevoked, false)),
  });
}

export async function createApiKey(data: {
  userId: string;
  keyHash: string;
  keyPrefix: string;
  label: string;
}) {
  const [key] = await db.insert(apiKeys).values(data).returning();
  return key;
}

export async function revokeApiKey(keyId: string, userId: string) {
  const [revoked] = await db
    .update(apiKeys)
    .set({ isRevoked: true, revokedAt: new Date() })
    .where(and(eq(apiKeys.id, keyId), eq(apiKeys.userId, userId)))
    .returning();
  return revoked;
}

export async function updateApiKeyUsage(keyHash: string) {
  await db
    .update(apiKeys)
    .set({
      lastUsedAt: new Date(),
      requestCount: sql`${apiKeys.requestCount} + 1`,
    })
    .where(eq(apiKeys.keyHash, keyHash));
}

export async function countActiveKeysByUserId(userId: string) {
  const keys = await db.query.apiKeys.findMany({
    where: and(eq(apiKeys.userId, userId), eq(apiKeys.isRevoked, false)),
    columns: { id: true },
  });
  return keys.length;
}
