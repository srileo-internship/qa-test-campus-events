type Env = Record<string, string | undefined>;

/**
 * The Git commit this deployment was built from.
 *
 * The Docker image and most hosts set COMMIT_SHA (see the Dockerfile); Vercel sets
 * VERCEL_GIT_COMMIT_SHA. If your host uses another name, map it to COMMIT_SHA in the
 * host's settings. The program's deployment gate compares this value with the commit
 * you submit, so it must never be guessed.
 */
export function resolveCommit(env: Env): string {
  const commit = env.COMMIT_SHA?.trim() || env.VERCEL_GIT_COMMIT_SHA?.trim();
  return commit || "unknown";
}
