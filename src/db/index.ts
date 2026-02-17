import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";
import { env } from "@/lib/env";

// Create postgres.js client
// Use low max to avoid exhausting Supabase's session-mode pool limit.
// For production, use the Supabase pooler URL (port 6543) in DATABASE_URL.
const client = postgres(env.DATABASE_URL, {
  max: 3,
  idle_timeout: 10,
  connect_timeout: 10,
});

export const db = drizzle(client, { schema });
