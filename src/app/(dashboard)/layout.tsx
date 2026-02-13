import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { Sidebar } from "@/components/dashboard/sidebar";
import { Header } from "@/components/dashboard/header";
import { getAccountsByUserId, getPropFirmAccountsByUserId } from "@/db/queries/accounts";
import { getAlertCountByUserId } from "@/db/queries/insights";
import { computeAccountCompliance } from "@/lib/utils/compliance";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Onboarding gate + data loading.
  // The onboarding redirect runs in its own try/catch so redirect() propagates
  // (it throws NEXT_REDIRECT) while auth/DB errors are handled gracefully.
  let userId: string | null = null;
  try {
    const { userId: clerkId } = await auth();
    if (clerkId) {
      const user = await db.query.users.findFirst({
        where: eq(users.clerkId, clerkId),
      });
      if (!user || !user.onboardingCompleted) {
        redirect("/onboarding");
      }
      userId = user.id;
    }
  } catch (e: unknown) {
    // redirect() throws a NEXT_REDIRECT error — re-throw so Next.js handles it
    if (e && typeof e === "object" && "digest" in e && typeof (e as { digest: unknown }).digest === "string" && (e as { digest: string }).digest.startsWith("NEXT_REDIRECT")) throw e;
    // Otherwise auth/DB isn't configured — continue to render shell
  }

  let accounts: { id: string; name: string; accountType: string }[] = [];
  let alertCount = 0;
  let complianceStatus: "compliant" | "at_risk" | "breached" = "compliant";

  try {
    if (userId) {
      const userAccounts = await getAccountsByUserId(userId);
      accounts = userAccounts.map((a) => ({
        id: a.id,
        name: a.name,
        accountType: a.accountType,
      }));

      alertCount = await getAlertCountByUserId(userId);

      // Determine overall compliance status from prop firm accounts
      const propAccounts = await getPropFirmAccountsByUserId(userId);
      if (propAccounts.length > 0) {
        for (const account of propAccounts) {
          try {
            const result = await computeAccountCompliance(account);
            if (!result.compliance.isCompliant) {
              complianceStatus = "breached";
              break;
            }
            if (result.compliance.alerts.some((a) => a.severity === "critical" || a.severity === "warning")) {
              complianceStatus = "at_risk";
            }
          } catch {
            // Skip accounts that fail to compute
          }
        }
      }
    }
  } catch {
    // Data loading failed — render shell with defaults
  }

  return (
    <div className="flex h-screen overflow-hidden bg-[var(--bg-page)]">
      <Sidebar alertCount={alertCount} complianceStatus={complianceStatus} />
      <div className="flex flex-1 flex-col overflow-hidden">
        <Header accounts={accounts} />
        <main className="flex-1 overflow-y-auto p-4 lg:p-6">{children}</main>
      </div>
    </div>
  );
}
