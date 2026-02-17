import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";
import { env } from "@/lib/env";

// Detect transaction-mode pooler (Supabase port 6543).
// pgBouncer in transaction mode does not support prepared statements.
const isPooler = env.DATABASE_URL.includes(":6543");

const client = postgres(env.DATABASE_URL, {
  max: 3,
  idle_timeout: 10,
  connect_timeout: 10,
  prepare: !isPooler,
});

export const db = drizzle(client, { schema });
