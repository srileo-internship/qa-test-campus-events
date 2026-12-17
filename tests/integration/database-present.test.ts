import { describe, expect, it } from "vitest";

// The integration suites skip without DATABASE_URL, which is right on a laptop but would hide them in
// the pipeline. GitHub Actions sets CI=true: there, a missing DATABASE_URL fails the run.
describe("integration test set-up", () => {
  it.runIf(process.env.CI === "true")("has DATABASE_URL in the pipeline, so no integration suite is skipped", () => {
    expect(process.env.DATABASE_URL, "Set DATABASE_URL on the test job").toBeTruthy();
  });
});
