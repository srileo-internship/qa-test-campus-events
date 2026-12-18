# Runbook

Purpose: how a stranger deploys, rolls back and repairs this system without asking you. Reviewed at gate G6.

## Deploy

1. Merge a pull request into main. CI (`ci.yml`) and the end-to-end tests (`e2e.yml`) run on main.
2. When CI passes, the **Deploy** workflow starts by itself (Actions tab → Deploy). It runs only for a push to main whose CI succeeded; a failed CI never deploys.
3. It checks out exactly the commit that passed CI and runs `npm run db:migrate` against production **before** the new version takes traffic. The log lists every applied migration (`applied 002_venue_slot.sql at …`) and the count. If any migration fails, the job stops and nothing is deployed.
4. It builds and deploys with `COMMIT_SHA` set to that commit.
5. It polls `PRODUCTION_URL/health` until `commit` equals the deployed commit, or fails after a minute.
6. Confirm by hand: open `/health` and compare `commit` with the head of main on GitHub. Then open `/api/requests` without signing in: it must answer 401 (the API stays closed until sign-in, #51).

Until production is provisioned the Deploy job ends with the notice "Production secrets are not set; nothing was deployed".

To run the production image locally exactly as it ships:

```sh
docker build --build-arg COMMIT_SHA=$(git rev-parse HEAD) -t campus-events:$(git rev-parse --short HEAD) .
docker run --rm -p 3000:3000 -e DATABASE_URL=postgres://… campus-events:<sha>
curl http://localhost:3000/health
```

The image is multi-stage, runs as a non-root user (uid 1001) and holds only the standalone server.

## Rollback

On Vercel: Deployments → the previous production deployment → **Promote to Production**. With the Docker image: stop the running container and start the previous tag.

1. Find the previous release: the tag before the current one (`git tag --sort=-creatordate`), or the previous deployment.
2. Promote it (Vercel) or run it (`docker run … campus-events:<previous-sha>`).
3. Confirm `/health` reports the previous commit and `/api/requests` answers 401.
4. Database: migrations only add tables and columns, never drop them, so the previous version runs against the newer schema. Do **not** roll a migration back by hand; if one is wrong, fix it forward with a new migration.

**Rehearsed** on 18 Dec 2026 at 18:42 IST with the two latest release images on a laptop, against PostgreSQL 18 with all three migrations applied: `campus-events:2dd5e48` served `/health` with commit `2dd5e48e75`; it was stopped and `campus-events:3a5b4d2` started; `/health` reported `3a5b4d2` in under one second, and `/api/requests` answered 401 before and after. Not yet rehearsed on a production host, because none is provisioned; repeat it there on the first release.

## Common failures

| Symptom | Confirm the cause | Fix |
| ------- | ----------------- | --- |
| Every API call answers 500 | Server log shows `requests_api_failed` with a connection code (`ECONNREFUSED`, `28P01`) | Check `DATABASE_URL` in the host's settings and that the database is awake (Neon wakes on the next query); redeploy after correcting it |
| Server will not start: "DATABASE_URL is not set" | The log line at start-up names the variable | Set the variable in the host's environment settings; never in the code |
| Deploy stopped at "Migrate the database" | The job log shows `Migration failed: …` with PostgreSQL's reason | Fix the migration in a new pull request; nothing was deployed, production still runs the previous version |
| A double booking appears (INC-001) | `select conname from pg_constraint where conname = 'event_request_no_overlap'` returns nothing; `select name from schema_migrations` lacks 002 | Resolve overlapping bookings with the events office, then `npm run db:migrate` (postmortem-INC-001.md) |
| `/health` reports `unknown` or an old commit | Compare `commit` with main; check the Deploy run for that commit | `COMMIT_SHA` was not set at build, or an old deployment is promoted: redeploy from the Deploy workflow |
| Build fails in CI | The failing step in the Actions log | Fix on a branch; main is never deployed without a green CI |
| First request after idle is slow | The database was suspended while idle (if the plan does that) | Expected on a free plan; nothing to fix unless it exceeds the 2-second target in QR-001 |

What to monitor first: the `/health` commit against main after every deploy, and the count of 500 answers in the host's logs (`requests_api_failed`). A rise in 409 "venue taken" is normal in fest week.

## Contacts

- System owner during the internship: the developer, through the repository's issues.
- Client: the events coordinator, events office (Ms Raghavan), through the college's events office address.
- Hosting status: https://www.vercel-status.com · Database status: https://neonstatus.com
- Support: Vercel and Neon support pages from each dashboard's Help menu.
