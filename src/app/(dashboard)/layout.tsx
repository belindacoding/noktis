import { auth } from "@clerk/nextjs/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { Sidebar } from "@/components/dashboard/sidebar";
import { Header } from "@/components/dashboard/header";
import { getAccountsByUserId } from "@/db/queries/accounts";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let accounts: { id: string; name: string; accountType: string }[] = [];

  try {
    const { userId: clerkId } = await auth();
    if (clerkId) {
      const user = await db.query.users.findFirst({
        where: eq(users.clerkId, clerkId),
      });
      if (user) {
        const userAccounts = await getAccountsByUserId(user.id);
        accounts = userAccounts.map((a) => ({
          id: a.id,
          name: a.name,
          accountType: a.accountType,
        }));
      }
    }
  } catch {
    // Auth may not be configured in dev
  }

  return (
    <div className="flex h-screen overflow-hidden bg-[var(--bg-page)]">
      <Sidebar />
      <div className="flex flex-1 flex-col overflow-hidden">
        <Header accounts={accounts} />
        <main className="flex-1 overflow-y-auto p-4 lg:p-6">{children}</main>
      </div>
    </div>
  );
}
