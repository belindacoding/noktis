import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function getUserByClerkId(clerkId: string) {
  return db.query.users.findFirst({
    where: eq(users.clerkId, clerkId),
  });
}

export async function createUser(data: {
  clerkId: string;
  email: string;
  name?: string | null;
  avatarUrl?: string | null;
}) {
  const [user] = await db
    .insert(users)
    .values({
      clerkId: data.clerkId,
      email: data.email,
      name: data.name ?? null,
      avatarUrl: data.avatarUrl ?? null,
      timezone: "UTC",
      baseCurrency: "USD",
      plan: "free",
      onboardingCompleted: false,
    })
    .returning();
  return user;
}

export async function updateUser(
  userId: string,
  data: Partial<{
    email: string;
    name: string | null;
    avatarUrl: string | null;
    timezone: string;
    baseCurrency: string;
    onboardingCompleted: boolean;
    plan: string;
    stripeCustomerId: string | null;
    stripeSubscriptionId: string | null;
  }>
) {
  const [updated] = await db
    .update(users)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(users.id, userId))
    .returning();
  return updated;
}
