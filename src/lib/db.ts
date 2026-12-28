import { Pool, types, type PoolClient } from "pg";

// Every amount fits into a normal number, and a date must stay a plain "2026-12-29".
types.setTypeParser(20, Number);
types.setTypeParser(1082, (value) => value);

const globals = globalThis as unknown as { invoxPool?: Pool };

export function pool() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set. See README.md.");
  // Next.js reloads this file while developing. One pool has to survive that.
  return (globals.invoxPool ??= new Pool({ connectionString: process.env.DATABASE_URL, max: 5, idleTimeoutMillis: 10_000 }));
}

type Runner = Pick<PoolClient, "query">;

export async function rows<T>(sql: string, values: unknown[] = [], client: Runner = pool()): Promise<T[]> {
  return (await client.query(sql, values)).rows as T[];
}

export async function one<T>(sql: string, values: unknown[] = [], client: Runner = pool()): Promise<T | undefined> {
  return (await rows<T>(sql, values, client))[0];
}

/** Everything inside is saved together, or nothing is. */
export async function transaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool().connect();
  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => null);
    throw error;
  } finally {
    client.release();
  }
}
