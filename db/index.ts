import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const url = process.env.DATABASE_URL || "postgres://user:pass@localhost:5432/xag";

const g = globalThis as unknown as { _pg?: ReturnType<typeof postgres> };
// prepare:false keeps it compatible with transaction-mode poolers (Supabase/Neon)
const client = g._pg ?? postgres(url, { max: 1, prepare: false });
if (process.env.NODE_ENV !== "production") g._pg = client;

export const db = drizzle(client, { schema });
export { schema };
