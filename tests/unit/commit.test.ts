import { describe, expect, it } from "vitest";
import { resolveCommit } from "@/lib/commit";

describe("resolveCommit", () => {
  it("uses COMMIT_SHA when it is set", () => {
    expect(resolveCommit({ COMMIT_SHA: "abc1234", VERCEL_GIT_COMMIT_SHA: "def5678" })).toBe(
      "abc1234",
    );
  });

  it("falls back to VERCEL_GIT_COMMIT_SHA", () => {
    expect(resolveCommit({ VERCEL_GIT_COMMIT_SHA: "def5678" })).toBe("def5678");
  });

  it("ignores blank values", () => {
    expect(resolveCommit({ COMMIT_SHA: "  ", VERCEL_GIT_COMMIT_SHA: "def5678" })).toBe("def5678");
  });

  it("reports unknown when no commit is available", () => {
    expect(resolveCommit({})).toBe("unknown");
  });
});
