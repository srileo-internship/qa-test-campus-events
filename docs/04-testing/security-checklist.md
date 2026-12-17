# Security checklist

Purpose: a check of the built system against the OWASP Top 10 (2025 edition), with evidence for every answer. Reviewed at gate G5.

Checked on main at `3a5b4d2`, 17 Dec 2026. A box is ticked only where I can point to evidence. Sign-in is not built (#51), so every API call is refused with 401 today; several items below are checked in the domain layer, which receives the caller explicitly and is tested with each role.

## A01 Broken Access Control

- [x] Every route handler and server action checks the user's role on the server. Evidence: every handler in `src/lib/requests/handlers.ts` calls `getCaller()` first and answers 401 without one; each command then checks the role (`createDraft`, `submitRequest`, `approveAsDepartment`, `clear`, `previewSeries`). Tests: "refuses a role that is not an organiser" (unit/submission.test.ts), "refuses an organiser or security, who cannot approve at this step" (unit/approval.test.ts), "refuses any role but security" (unit/clearance.test.ts). There are no server actions.
- [x] A user cannot read or change another user's records by changing an ID in the address or request body. Evidence: queries are scoped by the caller's club or department, not by the ID alone (`findForClub`, `findForDepartment` in repository.ts). Tests: "answers 404 for another club's request, so its existence is not confirmed" (unit/submission.test.ts), "answers 404 to another department's approver and changes nothing" (integration/approval.test.ts), "refuses a draft for another club, without saving" (unit/drafts.test.ts). The body cannot carry `state` or other system fields: TC-015.
- [x] New routes are closed until opened for a role (deny by default). Evidence: `getCaller()` returns null until sign-in exists, so every route is closed; tests/e2e/api.spec.ts checks every request endpoint answers 401 and fails the day one opens by mistake.

## A02 Security Misconfiguration

- [x] Production shows no stack traces or debug output to users. Evidence: unexpected errors return `{ "error": "Something went wrong. Try again in a minute." }` and log only an event name and error code (`respond()` in handlers.ts); test "hides an unexpected failure behind a 500 without internal details" (unit/drafts.test.ts) checks neither the answer nor the log contains the database address. An unknown address is a plain 404 without stack frames (e2e/api.spec.ts). `poweredByHeader: false` in next.config.ts.
- [ ] No default or shared passwords; the database user cannot drop tables. Finding: there are no passwords in the code, but the application connects as the table owner and can drop tables. Defect #70, fixed at deployment (G6) with a separate migration owner and a restricted application role.
- [ ] Security headers and cookie settings (Secure, HttpOnly, SameSite) are deliberate. Not done: there are no cookies yet (no sign-in), and no security headers are set beyond Next.js defaults. The session cookie settings come with #51 (ADR-0003); a Content-Security-Policy and `X-Content-Type-Options` belong with the first screens. Tracked in the next sprint's plan.

## A03 Software Supply Chain Failures

- [x] `npm audit --audit-level=high` runs in the pipeline and blocks the build. Evidence: the "Dependency audit" job in `.github/workflows/ci.yml` has no `continue-on-error` since #65; it passed on `3a5b4d2` (CI run 50035266659).
- [x] The lockfile is committed and dependencies are pinned. Evidence: `package-lock.json` is committed and the pipeline installs with `npm ci`, which fails if the lockfile and package.json disagree.
- [x] Each high or critical finding is fixed, or recorded here with why it does not apply and when you will look again. Evidence: `npm audit --audit-level=high` reports 0 vulnerabilities on 17 Dec; nothing to record. Next look: every pipeline run.

## A04 Cryptographic Failures

- [ ] Every page and API is served over HTTPS in production. Not yet applicable: the application is not deployed (G6). The host chosen in ADR-0002 serves HTTPS only; I will check it with the live address at G6.
- [x] Passwords, if you store any, are hashed with bcrypt or Argon2 by a proven library. Not applicable: no passwords are stored; sign-in will use Google accounts (ADR-0003).
- [x] Secrets live in environment variables, never in the repository; the secret scan is clean. Evidence: `DATABASE_URL` is read from the environment (`readDatabaseUrl` in src/lib/db.ts, tested); `.env` is git-ignored and only `.env.example` without values is committed; gitleaks scans every commit in the pipeline and passed on `3a5b4d2`.

## A05 Injection

- [x] Every database query is parameterised; no SQL is built by joining strings with input. Evidence: every query in repository.ts passes values as `$n` parameters. The only SQL built from text is the slot range (`slot.ts`), whose arguments are literal types of column names and placeholders, never values (#61). The list filters use parameters with `$2::text is null or state = $2` (#59).
- [x] Output is escaped by React; no `dangerouslySetInnerHTML` with user content. Evidence: `grep -rn dangerouslySetInnerHTML src` finds nothing; the only page renders static text.

## A06 Insecure Design

- [x] Workflow steps cannot be skipped or repeated by calling the API directly. Evidence: every transition updates `where id = $1 and state = $2` with the state it read, so a skipped or repeated step changes nothing and answers 409. Tests: "refuses a second submission of the same request", "lets only one of two simultaneous submissions through", "lets only one of two simultaneous approvals through, with one history row", "refuses a request that has not passed its department" (clearance).
- [ ] Limits exist where abuse is likely (sign-in attempts, request creation). Finding: none yet. There is no sign-in to limit, and the club limit of 5 waiting requests (REQ-019) is a should-have that is not built. Next sprint: REQ-019, and a rate limit on request creation per user when sign-in lands.

## A07 Authentication Failures

- [ ] Authentication uses an established library, not your own code. Not built (#51). Planned with Auth.js and Google (ADR-0003), not my own code.
- [ ] Sessions expire, and signing out ends the session on the server. Not built (#51).
- [x] Sign-in gives the same message for an unknown account and a wrong password. Not applicable: Google sign-in has no passwords here; an address outside @netravati.example will be refused with one message (REQ-001).

## A08 Software or Data Integrity Failures

- [x] Roles, prices, owners and states are decided on the server, never taken from the browser. Evidence: the state moves only through server commands; the role and club come from the caller, never the body; `state`, `needsSecurity` and `lateCancellation` are refused as input (TC-015, and the submission re-check strips them, #59).
- [x] Every input is validated on the server with a schema. Evidence: `requestInputSchema` and `transitionInputSchema` (rules.ts) and the series schema (series.ts) are strict zod schemas at the boundary; query parameters are checked by `readPage` and `readFilter`. Tests: unit/request-rules.test.ts, unit/approval.test.ts ("the transition body"), unit/series.test.ts.

## A09 Security Logging and Alerting Failures

- [ ] Failed sign-ins and refused requests are logged with an ID and a time. Finding: only unexpected failures are logged; refusals (403, 404, 409) are not. Defect #71, with sign-in.
- [x] Logs hold no passwords, tokens or personal data. Evidence: the only log line is `{ event: "requests_api_failed", code }`; the 500 test checks the log does not contain the database address.

## A10 Mishandling of Exceptional Conditions

- [x] Errors are handled centrally and return a clear status without internal details. Evidence: `respond()` in handlers.ts maps known errors to 400, 403, 404 and 409 with field messages in the contract's Error shape, and anything else to 500 without details (unit/drafts.test.ts, unit/series.test.ts "answers 400 through the handler in the contract's Error shape").
- [x] When something fails, the system refuses rather than allowing (fails closed). Evidence: a venue that cannot be found is refused, never treated as unlimited (`seatProblem`, tested); a series with a taken week saves nothing (integration/series.test.ts); with no caller, everything is 401.

## Scan results

On main at `3a5b4d2`, 17 Dec 2026:

- Secret scan (gitleaks, every commit in the history): passed, no findings. CI run 50035266659, job "Secret scan (gitleaks)".
- Dependency audit (`npm audit --audit-level=high`): 0 vulnerabilities, blocking since #65. Same run, job "Dependency audit".
- OWASP ZAP baseline: not run. With no screens and every API call answering 401, a baseline scan would see only the template page; I will run it against the live address at G6.

Findings and actions: #70 (database owner) and #71 (refusals not logged) logged as defects; security headers, cookies and limits planned with sign-in.
