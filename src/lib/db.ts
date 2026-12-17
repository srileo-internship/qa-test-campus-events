import { Pool, type QueryResultRow } from "pg";

// Server-side only. Never import this file from a client component.

type Env = Record<string, string | undefined>;

let pool: Pool | undefined;

/**
 * Reads DATABASE_URL when the database is first needed, not when the module loads,
 * so the application builds and the unit tests run without a database.
 */
export function readDatabaseUrl(env: Env): string {
  const url = env.DATABASE_URL?.trim();
  if (!url) {
    throw new Error(
      "DATABASE_URL is not set. Copy .env.example to .env and fill it in, " +
        "or set it in your host's environment settings.",
    );
  }
  return url;
}

/** One shared connection pool per server process, created on first use. */
export function getPool(): Pool {
  pool ??= new Pool({ connectionString: readDatabaseUrl(process.env), max: 5 });
  return pool;
}

/**
 * Runs one parameterised query. Always pass user input in `values`, never inside `text`:
 * query("select * from items where id = $1", [id]).
 */
export async function query<Row extends QueryResultRow>(text: string, values: unknown[] = []) {
  return getPool().query<Row>(text, values);
}

/** Closes the pool. Tests and scripts call this so the process can exit. */
export async function closePool(): Promise<void> {
  if (pool) {
    const current = pool;
    pool = undefined;
    await current.end();
  }
}
