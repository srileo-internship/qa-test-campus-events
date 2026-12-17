import { describe, expect, it } from "vitest";
import { readDatabaseUrl } from "@/lib/db";

describe("readDatabaseUrl", () => {
  it("returns the configured address", () => {
    expect(readDatabaseUrl({ DATABASE_URL: " postgres://localhost:5432/app " })).toBe(
      "postgres://localhost:5432/app",
    );
  });

  it("explains what to do when DATABASE_URL is missing", () => {
    expect(() => readDatabaseUrl({})).toThrow(/DATABASE_URL is not set/);
  });
});
