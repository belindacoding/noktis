import { z } from "zod";

// ── Server-side environment variables ──────────────────────────────────────
const serverSchema = z.object({
  // Required
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  CLERK_SECRET_KEY: z.string().min(1, "CLERK_SECRET_KEY is required"),
  STRIPE_SECRET_KEY: z.string().min(1, "STRIPE_SECRET_KEY is required"),
  STRIPE_WEBHOOK_SECRET: z.string().min(1, "STRIPE_WEBHOOK_SECRET is required"),
  STRIPE_STARTER_PRICE_ID: z.string().min(1, "STRIPE_STARTER_PRICE_ID is required"),
  STRIPE_PRO_PRICE_ID: z.string().min(1, "STRIPE_PRO_PRICE_ID is required"),
  STRIPE_ELITE_PRICE_ID: z.string().min(1, "STRIPE_ELITE_PRICE_ID is required"),
  ANTHROPIC_API_KEY: z.string().min(1, "ANTHROPIC_API_KEY is required"),
  RESEND_API_KEY: z.string().min(1, "RESEND_API_KEY is required"),

  // Optional
  UPSTASH_REDIS_REST_URL: z.string().optional(),
  UPSTASH_REDIS_REST_TOKEN: z.string().optional(),
  R2_ACCESS_KEY_ID: z.string().optional(),
  R2_SECRET_ACCESS_KEY: z.string().optional(),
  R2_BUCKET_NAME: z.string().optional(),
  R2_ENDPOINT: z.string().optional(),
  INNGEST_EVENT_KEY: z.string().optional(),
  INNGEST_SIGNING_KEY: z.string().optional(),
  ALPHA_VANTAGE_API_KEY: z.string().optional(),
  CRON_SECRET: z.string().optional(),
});

// ── Client-side environment variables ──────────────────────────────────────
const clientSchema = z.object({
  NEXT_PUBLIC_APP_URL: z.string().min(1, "NEXT_PUBLIC_APP_URL is required"),
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: z.string().min(1, "NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY is required"),
  NEXT_PUBLIC_POSTHOG_KEY: z.string().optional(),
  NEXT_PUBLIC_POSTHOG_HOST: z.string().optional(),
  NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: z.string().optional(),
});

type ServerEnv = z.infer<typeof serverSchema>;
type ClientEnv = z.infer<typeof clientSchema>;

// ── Per-key lazy validation ────────────────────────────────────────────────
// Validates each env var on first access rather than all at once. This way
// accessing env.DATABASE_URL won't fail because STRIPE_SECRET_KEY is missing.
// Missing vars surface as clear errors at the point of use.

const serverKeySchemas = serverSchema.shape;
const clientKeySchemas = clientSchema.shape;
const serverCache = new Map<string, unknown>();
const clientCache = new Map<string, unknown>();

export const env: ServerEnv = new Proxy({} as ServerEnv, {
  get(_, prop: string) {
    if (serverCache.has(prop)) return serverCache.get(prop);

    const keySchema = serverKeySchemas[prop as keyof typeof serverKeySchemas];
    if (!keySchema) return undefined;

    const result = keySchema.safeParse(process.env[prop]);
    if (!result.success) {
      throw new Error(
        `Environment variable ${prop} is missing or invalid: ${result.error.issues[0].message}`
      );
    }
    serverCache.set(prop, result.data);
    return result.data;
  },
});

export const clientEnv: ClientEnv = new Proxy({} as ClientEnv, {
  get(_, prop: string) {
    if (clientCache.has(prop)) return clientCache.get(prop);

    const keySchema = clientKeySchemas[prop as keyof typeof clientKeySchemas];
    if (!keySchema) return undefined;

    const result = keySchema.safeParse(process.env[prop]);
    if (!result.success) {
      throw new Error(
        `Client environment variable ${prop} is missing or invalid: ${result.error.issues[0].message}`
      );
    }
    clientCache.set(prop, result.data);
    return result.data;
  },
});
