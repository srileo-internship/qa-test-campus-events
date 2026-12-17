import { expect, test } from "@playwright/test";

test("the home page shows its main heading", async ({ page }) => {
  await page.goto("/");

  await expect(
    page.getByRole("heading", { level: 1, name: "Your project starts here" }),
  ).toBeVisible();
});

test("the skip link moves keyboard users to the main content", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");

  await expect(page.getByRole("link", { name: "Skip to main content" })).toBeFocused();
});

test("the health endpoint reports ok", async ({ request }) => {
  const response = await request.get("/health");

  expect(response.ok()).toBe(true);
  expect(await response.json()).toMatchObject({ status: "ok" });
});
