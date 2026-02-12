import { SignIn } from "@clerk/nextjs";

export default function SignInPage() {
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
    return (
      <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-7 text-center">
        <h2 className="text-lg font-semibold text-[var(--text-primary)]">
          Sign In
        </h2>
        <p className="mt-2 text-[13.5px] text-[var(--text-muted)]">
          Set NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY in .env.local to enable auth
        </p>
      </div>
    );
  }

  return <SignIn />;
}
