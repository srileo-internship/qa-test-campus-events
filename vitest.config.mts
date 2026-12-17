import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    // Unit tests may sit next to the code (src/loans/renew.test.ts) or in tests/unit.
    // End-to-end tests live in tests/e2e and run with Playwright, not Vitest.
    include: [
      "src/**/*.test.{ts,tsx}",
      "tests/unit/**/*.test.{ts,tsx}",
      "tests/integration/**/*.test.ts",
    ],
    coverage: {
      provider: "v8",
      // Core modules: everything under src/ except tests, pages and layouts, which the
      // end-to-end tests cover. Phase 4: add thresholds that match the gate's rubric.
      include: ["src/**/*.{ts,tsx}"],
      exclude: [
        "src/**/*.d.ts",
        "src/**/*.test.{ts,tsx}",
        "src/app/**/{page,layout,loading,error,not-found}.tsx",
      ],
      reporter: ["text", "json-summary"],
      // The test report and the gate read docs/04-testing/coverage/coverage-summary.json.
      reportsDirectory: "docs/04-testing/coverage",
    },
  },
});
