import { auth } from "@clerk/nextjs/server";
import { ExternalLink } from "lucide-react";
import { getUserByClerkId } from "@/db/queries/users";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { PreferencesForm } from "@/components/settings/preferences-form";
import { DeleteAccountDialog } from "@/components/settings/delete-account-dialog";

export default async function SettingsPage() {
  let user: Awaited<ReturnType<typeof getUserByClerkId>> = undefined;

  try {
    const { userId: clerkId } = await auth();
    if (clerkId) {
      user = await getUserByClerkId(clerkId);
    }
  } catch {
    // DB not available — show minimal page
  }

  if (!user) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            Settings
          </h1>
          <p className="mt-1 text-[13.5px] text-[var(--text-muted)]">
            Manage your account preferences
          </p>
        </div>
        <div className="flex h-[200px] items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)]">
          <p className="text-[13.5px] text-[var(--text-muted)]">
            Unable to load settings. Please try refreshing the page.
          </p>
        </div>
      </div>
    );
  }

  const initials = user.name
    ? user.name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : user.email[0].toUpperCase();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">
          Settings
        </h1>
        <p className="mt-1 text-[13.5px] text-[var(--text-muted)]">
          Manage your account preferences
        </p>
      </div>

      {/* Profile Section */}
      <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-7">
        <p className="text-[12px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Profile
        </p>

        <div className="mt-4 flex items-center gap-4">
          <Avatar size="lg">
            {user.avatarUrl && (
              <AvatarImage src={user.avatarUrl} alt={user.name || "Avatar"} />
            )}
            <AvatarFallback className="bg-[var(--brand-primary)]/10 text-[var(--brand-primary)]">
              {initials}
            </AvatarFallback>
          </Avatar>

          <div className="min-w-0">
            <p className="truncate text-[15px] font-semibold text-[var(--text-primary)]">
              {user.name || "—"}
            </p>
            <p className="truncate text-[13px] text-[var(--text-muted)]">
              {user.email}
            </p>
          </div>
        </div>

        <p className="mt-4 text-[12px] text-[var(--text-muted)]">
          Profile details are managed by your authentication provider.{" "}
          <a
            href="https://accounts.clerk.dev/user"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[var(--brand-primary)] hover:underline"
          >
            Edit profile
            <ExternalLink className="h-3 w-3" />
          </a>
        </p>
      </div>

      {/* Preferences Section */}
      <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-7">
        <p className="text-[12px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Preferences
        </p>

        <div className="mt-4">
          <PreferencesForm
            timezone={user.timezone}
            baseCurrency={user.baseCurrency}
          />
        </div>
      </div>

      {/* Danger Zone */}
      <div className="rounded-xl border border-red-500/20 bg-[var(--bg-card)] p-7">
        <p className="text-[12px] font-semibold uppercase tracking-wider text-red-500">
          Danger Zone
        </p>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[14px] font-medium text-[var(--text-primary)]">
              Delete Account
            </p>
            <p className="text-[13px] text-[var(--text-muted)]">
              Permanently delete your account and all associated data.
            </p>
          </div>
          <DeleteAccountDialog />
        </div>
      </div>
    </div>
  );
}
