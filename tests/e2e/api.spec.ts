import { expect, test } from "@playwright/test";

// The API as a client sees it over HTTP, on the built application. Until sign-in lands (#51,
// REQ-001), every request endpoint must stay closed: these tests fail the day one opens by mistake.

const ID = "6f1c9d2e-1b7a-4c3e-9a51-2d8f0e4b7c11";

const endpoints: { method: "get" | "post"; path: string; body?: unknown }[] = [
  { method: "get", path: "/api/requests" },
  { method: "post", path: "/api/requests", body: { title: "Robotics club meet" } },
  { method: "post", path: `/api/requests/${ID}/transitions`, body: { action: "submit" } },
  { method: "post", path: "/api/requests/series/preview", body: { weeks: 2 } },
  { method: "post", path: "/api/requests/series", body: { weeks: 2 } },
];

for (const { method, path, body } of endpoints) {
  test(`${method.toUpperCase()} ${path.replace(ID, "{id}")} refuses an anonymous caller with 401 in the contract's Error shape`, async ({ request }) => {
    const response = await request[method](path, body === undefined ? {} : { data: body });
    expect(response.status()).toBe(401);
    expect(response.headers()["content-type"]).toContain("application/json");
    expect(await response.json()).toEqual({ error: "Sign in first." });
  });
}

test("the health endpoint is never cached and names the commit", async ({ request }) => {
  const response = await request.get("/health");
  expect(response.headers()["cache-control"]).toContain("no-store");
  const body = await response.json();
  expect(body.status).toBe("ok");
  expect(typeof body.commit).toBe("string");
});

test("an unknown address answers 404, not an error page with internals", async ({ request }) => {
  const response = await request.get("/api/not-a-route");
  expect(response.status()).toBe(404);
  // A stack trace would show frames like "    at handler (/app/src/…)" or a node_modules path.
  const body = await response.text();
  expect(body).not.toContain("node_modules");
  expect(body).not.toMatch(/\n\s+at \S+ \(\//);
});
