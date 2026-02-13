import { auth, currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getUserByClerkId } from "@/db/queries/users";
import { OnboardingWizard } from "@/components/onboarding/onboarding-wizard";

export default async function OnboardingPage() {
  const { userId: clerkId } = await auth();
  if (!clerkId) {
    redirect("/sign-in");
  }

  let user = await getUserByClerkId(clerkId);

  // Webhook race condition: create user inline if no DB record exists
  if (!user) {
    const clerkUser = await currentUser();
    if (!clerkUser) {
      redirect("/sign-in");
    }

    const email = clerkUser.emailAddresses?.[0]?.emailAddress;
    if (!email) {
      redirect("/sign-in");
    }

    const name =
      [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(" ") ||
      null;

    const [created] = await db
      .insert(users)
      .values({
        clerkId,
        email,
        name,
        avatarUrl: clerkUser.imageUrl ?? null,
        timezone: "UTC",
        baseCurrency: "USD",
        plan: "free",
        onboardingCompleted: false,
      })
      .onConflictDoNothing({ target: users.clerkId })
      .returning();

    // If onConflictDoNothing returned nothing, the webhook beat us — fetch again
    user = created ?? (await getUserByClerkId(clerkId));
    if (!user) {
      redirect("/sign-in");
    }
  }

  // Already completed onboarding — send to dashboard
  if (user.onboardingCompleted) {
    redirect("/dashboard");
  }

  return (
    <OnboardingWizard
      userId={user.id}
      userName={user.name}
      timezone={user.timezone}
      baseCurrency={user.baseCurrency}
    />
  );
}
