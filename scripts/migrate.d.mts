import type { Pool } from "pg";

/** Applies db/migrations/*.sql in order, each once. */
export function migrate(pool: Pool): Promise<void>;
