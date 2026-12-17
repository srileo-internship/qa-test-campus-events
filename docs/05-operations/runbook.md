# Runbook

Purpose: how a stranger deploys, rolls back and repairs this system without asking you. Reviewed at gate G6.

## Deploy

_Numbered steps from a merged pull request to a verified release: what triggers the deployment, where to watch it, how database migrations run, and how to confirm success (open `/health` and check that `commit` matches the commit on `main`). Include the exact commands and where to click. Test the steps by following them yourself._

## Rollback

_Numbered steps to return production to the previous working version, how long it takes, and how to confirm it worked. Say what happens to the database: can the previous version run against the current schema? A strong rollback section has been rehearsed, and says when it was._

## Common failures

_For each failure you can foresee or have seen: the symptom, how to confirm the cause, and the fix. Cover at least the database being unreachable, a missing or wrong environment variable, a failed build or pipeline, and the host's free tier sleeping or running out of quota._

| Symptom | Likely cause | How to confirm | Fix |
| ------- | ------------ | -------------- | --- |
|         |              |                |     |

## Contacts

_Who to contact for what: the system's owner, the client contact, the hosting and database providers' status pages and support links. Use roles and official links; no personal phone numbers._
