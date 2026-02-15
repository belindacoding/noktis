import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getUserByClerkId } from "@/db/queries/users";
import {
  createJournalEntry,
  getJournalEntryByDate,
  updateJournalEntry,
} from "@/db/queries/journal";
import { journalFullEntrySchema } from "@/lib/validations/journal";

export async function POST(req: Request) {
  const { userId: clerkId } = await auth();
  if (!clerkId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await getUserByClerkId(clerkId);
  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = journalFullEntrySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { date, ...fields } = parsed.data;

  const existing = await getJournalEntryByDate(user.id, date);

  if (existing) {
    const updated = await updateJournalEntry(existing.id, user.id, fields);
    return NextResponse.json({ data: updated });
  }

  const entry = await createJournalEntry({
    userId: user.id,
    date,
    ...fields,
  });

  return NextResponse.json({ data: entry }, { status: 201 });
}

export async function PATCH(req: Request) {
  const { userId: clerkId } = await auth();
  if (!clerkId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await getUserByClerkId(clerkId);
  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { id, ...rest } = body as Record<string, unknown>;
  if (!id || typeof id !== "string") {
    return NextResponse.json(
      { error: "Missing entry id" },
      { status: 400 }
    );
  }

  const parsed = journalFullEntrySchema.partial().safeParse(rest);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const updated = await updateJournalEntry(id, user.id, parsed.data);
  if (!updated) {
    return NextResponse.json(
      { error: "Entry not found" },
      { status: 404 }
    );
  }

  return NextResponse.json({ data: updated });
}
