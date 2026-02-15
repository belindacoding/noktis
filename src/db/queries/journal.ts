import { db } from "@/db";
import { journalEntries } from "@/db/schema";
import { eq, and, gte, lte, asc } from "drizzle-orm";
import type { InferInsertModel } from "drizzle-orm";

type JournalInsert = InferInsertModel<typeof journalEntries>;

export async function createJournalEntry(data: JournalInsert) {
  const [entry] = await db
    .insert(journalEntries)
    .values(data)
    .returning();
  return entry;
}

export async function getJournalEntryByDate(userId: string, date: string) {
  return db.query.journalEntries.findFirst({
    where: and(
      eq(journalEntries.userId, userId),
      eq(journalEntries.date, date)
    ),
  });
}

export async function getJournalEntriesByMonth(
  userId: string,
  year: number,
  month: number
) {
  const firstDay = `${year}-${String(month).padStart(2, "0")}-01`;
  const lastDay = new Date(year, month, 0).getDate();
  const lastDayStr = `${year}-${String(month).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;

  return db.query.journalEntries.findMany({
    where: and(
      eq(journalEntries.userId, userId),
      gte(journalEntries.date, firstDay),
      lte(journalEntries.date, lastDayStr)
    ),
    orderBy: [asc(journalEntries.date)],
  });
}

export async function updateJournalEntry(
  entryId: string,
  userId: string,
  data: Partial<JournalInsert>
) {
  const [updated] = await db
    .update(journalEntries)
    .set({ ...data, updatedAt: new Date() })
    .where(
      and(eq(journalEntries.id, entryId), eq(journalEntries.userId, userId))
    )
    .returning();
  return updated;
}
