import { afterEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/health/route";

describe("GET /health", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("answers 200 with status ok and the commit", async () => {
    vi.stubEnv("COMMIT_SHA", "abc1234");

    const response = GET();

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("application/json");
    expect(await response.json()).toEqual({ status: "ok", commit: "abc1234" });
  });

  it("reports an unknown commit rather than failing", async () => {
    vi.stubEnv("COMMIT_SHA", "");
    vi.stubEnv("VERCEL_GIT_COMMIT_SHA", "");

    const body = await GET().json();

    expect(body).toEqual({ status: "ok", commit: "unknown" });
  });

  it("is never cached", () => {
    expect(GET().headers.get("cache-control")).toBe("no-store");
  });
});
