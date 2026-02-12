import { db } from "@/db";
import { accounts } from "@/db/schema";
import { eq } from "drizzle-orm";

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
