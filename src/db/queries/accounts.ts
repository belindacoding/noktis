import { db } from "@/db";
import { accounts, trades } from "@/db/schema";
import { eq, and, sql, inArray } from "drizzle-orm";
import type { InferInsertModel } from "drizzle-orm";

export async function getAccountsByUserId(userId: string) {
  return db.query.accounts.findMany({
    where: eq(accounts.userId, userId),
  });
}

export async function getAccountById(accountId: string) {
  return db.query.accounts.findFirst({
    where: eq(accounts.id, accountId),
  });
}

export async function getActiveAccountsByUserId(userId: string) {
  return db.query.accounts.findMany({
    where: eq(accounts.userId, userId),
  });
}

export async function getPropFirmAccountsByUserId(userId: string) {
  return db
    .select()
    .from(accounts)
    .where(
      and(
        eq(accounts.userId, userId),
        inArray(accounts.accountType, ["prop_challenge", "prop_funded"])
      )
    );
}

// ── CRUD ──────────────────────────────────────────────────────────

type AccountInsert = InferInsertModel<typeof accounts>;

export async function createAccount(data: AccountInsert) {
  const [account] = await db.insert(accounts).values(data).returning();
  return account;
}

export async function updateAccount(
  accountId: string,
  userId: string,
  data: Partial<AccountInsert>
) {
  const [updated] = await db
    .update(accounts)
    .set({ ...data, updatedAt: new Date() })
    .where(and(eq(accounts.id, accountId), eq(accounts.userId, userId)))
    .returning();
  return updated;
}

export async function deleteAccount(accountId: string, userId: string) {
  const [deleted] = await db
    .delete(accounts)
    .where(and(eq(accounts.id, accountId), eq(accounts.userId, userId)))
    .returning({ id: accounts.id });
  return deleted;
}

export async function getAccountWithTradeCount(
  accountId: string,
  userId: string
) {
  const account = await db.query.accounts.findFirst({
    where: and(eq(accounts.id, accountId), eq(accounts.userId, userId)),
  });

  if (!account) return null;

  const [countResult] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(trades)
    .where(eq(trades.accountId, accountId));

  return { ...account, tradeCount: countResult?.count ?? 0 };
}

export async function getAllActiveAccounts() {
  return db.query.accounts.findMany({
    where: eq(accounts.isActive, true),
  });
}

export async function getTradeCountsByAccountIds(accountIds: string[]) {
  if (accountIds.length === 0) return new Map<string, number>();

  const results = await db
    .select({
      accountId: trades.accountId,
      count: sql<number>`count(*)::int`,
    })
    .from(trades)
    .where(
      sql`${trades.accountId} IN ${sql.raw(`(${accountIds.map((id) => `'${id}'`).join(",")})`)}`
    )
    .groupBy(trades.accountId);

  const map = new Map<string, number>();
  for (const r of results) {
    map.set(r.accountId, r.count);
  }
  return map;
}
