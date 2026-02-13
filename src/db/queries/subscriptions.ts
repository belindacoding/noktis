import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function getUserByStripeCustomerId(customerId: string) {
  return db.query.users.findFirst({
    where: eq(users.stripeCustomerId, customerId),
  });
}

export async function updateUserSubscription(
  userId: string,
  data: {
    plan: string;
    stripeCustomerId?: string;
    stripeSubscriptionId?: string;
  }
) {
  const [updated] = await db
    .update(users)
    .set({
      plan: data.plan,
      ...(data.stripeCustomerId && {
        stripeCustomerId: data.stripeCustomerId,
      }),
      ...(data.stripeSubscriptionId && {
        stripeSubscriptionId: data.stripeSubscriptionId,
      }),
      updatedAt: new Date(),
    })
    .where(eq(users.id, userId))
    .returning();
  return updated;
}

export async function clearUserSubscription(userId: string) {
  const [updated] = await db
    .update(users)
    .set({
      plan: "free",
      stripeSubscriptionId: null,
      updatedAt: new Date(),
    })
    .where(eq(users.id, userId))
    .returning();
  return updated;
}
