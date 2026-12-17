// Applies db/migrations/*.sql in name order, each once, each in its own transaction.
// Usage: DATABASE_URL=… npm run db:migrate. Tests call migrate(pool) directly.
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import pg from "pg";

const folder = join(dirname(fileURLToPath(import.meta.url)), "..", "db", "migrations");

/** @param {import("pg").Pool} pool */
export async function migrate(pool) {
  // One runner at a time, so two test files or two deploys cannot apply the same file twice. The
  // lock is taken first, so it also covers creating the bookkeeping table.
  const client = await pool.connect();
  try {
    await client.query("select pg_advisory_lock(hashtext('schema_migrations'))");
    await client.query("create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())");
    const done = new Set((await client.query("select name from schema_migrations")).rows.map((row) => row.name));
    for (const name of readdirSync(folder).filter((file) => file.endsWith(".sql")).sort()) {
      if (done.has(name)) continue;
      await client.query("begin");
      try {
        await client.query(readFileSync(join(folder, name), "utf8"));
        await client.query("insert into schema_migrations (name) values ($1)", [name]);
        await client.query("commit");
      } catch (error) {
        await client.query("rollback");
        throw new Error(`Migration ${name} failed: ${error.message}`);
      }
    }
  } finally {
    await client.query("select pg_advisory_unlock(hashtext('schema_migrations'))");
    client.release();
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
  migrate(pool).then(() => pool.end()).then(() => console.log("Migrations applied."), (error) => {
    console.error(error.message);
    process.exit(1);
  });
}
