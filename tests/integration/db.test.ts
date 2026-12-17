import { afterAll, describe, expect, it } from "vitest";
import { closePool, query } from "@/lib/db";

// Runs only when DATABASE_URL is set: in the pipeline (Postgres service container)
// or on your laptop with a local database. Without it, the suite is skipped.
describe.skipIf(!process.env.DATABASE_URL)("database connection", () => {
  afterAll(async () => {
    await closePool();
  });

  it("answers a parameterised query", async () => {
    const result = await query<{ answer: number }>("select $1::int as answer", [42]);

    expect(result.rows).toEqual([{ answer: 42 }]);
  });
});
