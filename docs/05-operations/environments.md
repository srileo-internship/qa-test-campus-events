# Environments

Purpose: where the system runs, how it is configured and who can change it. Reviewed at gate G6.

## Environments

| Environment | Where it runs | Address | Deployed by | Database |
| ----------- | ------------- | ------- | ----------- | -------- |
| Local | A developer's laptop, `npm run dev`, or the Docker image (`docker run`) | http://localhost:3000 | By hand | PostgreSQL 18 in Docker |
| Pipeline | GitHub Actions, on every pull request and push to main | none (tests only) | `ci.yml`, `e2e.yml` | A throwaway PostgreSQL service per job |
| Production | Vercel (application) and Neon (PostgreSQL), as chosen in ADR-0002 | **Not provisioned yet** | `deploy.yml`, after CI passes on main | Neon, nearest region |

Production is not provisioned: no hosting account has been created for this project yet. `deploy.yml` stops with a notice until the secrets below exist, so nothing half-configured can go live. For G6 the program owner waived the live-address check; every other part of the release (image, pipeline, migrations, rollback, tag) is real and was run.

## Configuration

Every variable the application reads, matching `.env.example`. No real value is written here.

| Variable | Purpose | Secret | Local | Pipeline | Production |
| -------- | ------- | ------ | ----- | -------- | ---------- |
| `DATABASE_URL` | PostgreSQL connection address | Yes (password) | `.env` (git-ignored) | Job `env:`, throwaway service | Vercel environment variable, from Neon |
| `AUTH_SECRET` | Signs sessions once sign-in exists (#51) | Yes | `.env` | Not needed | Vercel environment variable |
| `APP_BASE_URL` | The application's own address, for links | No | `.env` | Not needed | Vercel environment variable |
| `COMMIT_SHA` | The commit `/health` reports | No | Docker build argument | Set from `github.sha` at build | Set by `deploy.yml` at build; Vercel's `VERCEL_GIT_COMMIT_SHA` is the fallback |
| `PORT` | Port the server listens on | No | 3000 by default | 3000 | Set by the host |

Deployment secrets, used only by `deploy.yml` and kept in GitHub Actions secrets of the `production` environment: `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`, `PRODUCTION_DATABASE_URL`; and the variable `PRODUCTION_URL` for the `/health` check.

## Hosting

- Application: Vercel's free Hobby plan; database: Neon's free PostgreSQL plan (ADR-0002, chosen because neither needs a card).
- The limits that matter here, to be read from each provider's pricing page on the day the accounts are created and recorded below with that date: the function time limit (a submission holds a transaction for well under a second), database storage, and whether the database suspends when idle and how long it takes to wake.
- Fallback if either changes its terms: Render (application) and Supabase (database), both with free plans; the Docker image runs on any container host unchanged.

## Access

- Deploy: only `deploy.yml`, from main, after CI passes. No one deploys from a laptop.
- Settings: the repository's administrators (the developer and the program's organisation) can change secrets and the `production` environment. The hosting and database accounts are to be created under the college IT office's address, not a personal one, so they can be handed over with the system.
- Handover: transfer the Vercel project and Neon project to the college's account, rotate every secret, and remove the developer's access (handover.md).

## Rotate a secret

For `AUTH_SECRET` (the same steps for any secret):

1. Generate a new value where it will be used: `openssl rand -base64 32`. Do not save it in a file or a message.
2. Paste it into the host's settings for Production only (Vercel: Project → Settings → Environment Variables), replacing the old value.
3. Redeploy from the Deploy workflow (re-run it on main's last commit) so the new value is read.
4. Check `/health` reports the commit and that signing in works. Rotating `AUTH_SECRET` signs everyone out: do it at a quiet time and tell the events office first.
5. If the old value leaked, treat every session as compromised and rotate at once, whatever the time.

For `PRODUCTION_DATABASE_URL`: change the database user's password in Neon first, then update the GitHub secret and the host's `DATABASE_URL`, then redeploy.

## Data and backups

Production data will live only in Neon. Neon's own restore window on the free plan is to be confirmed when the account is created; independent of it, a nightly `pg_dump` from a scheduled workflow to the college's storage is planned before real data goes in (action A4 in postmortem-INC-001.md). Restore: create an empty database, `psql < dump.sql`, run `npm run db:migrate`, point `DATABASE_URL` at it. Test data never reaches production: tests create their own synthetic clubs and users with random suffixes, and only the pipeline's throwaway database receives them.
