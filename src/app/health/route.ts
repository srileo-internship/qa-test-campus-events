import { resolveCommit } from "@/lib/commit";

// Answer every request fresh: the commit must be the one actually running.
export const dynamic = "force-dynamic";

/**
 * GET /health
 *
 * The program's deployment gate fetches this over HTTPS and compares `commit`
 * with the commit you submit. Keep the response shape; you may add fields.
 */
export function GET(): Response {
  return Response.json(
    { status: "ok", commit: resolveCommit(process.env) },
    { headers: { "Cache-Control": "no-store" } },
  );
}
