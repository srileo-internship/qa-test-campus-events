# Security checklist

Purpose: a check of the built system against the OWASP Top 10 (2025 edition), with evidence for every answer. Reviewed at gate G5.

_For each item, tick the box only when you can point to evidence: a test, a file and line, a pipeline run, a scan report. Write the evidence after the item. If an item does not apply, say why. If you found a weakness, link the defect issue._

## A01 Broken Access Control

- [ ] Every route handler and server action checks the user's role on the server. Evidence:
- [ ] A user cannot read or change another user's records by changing an ID in the address or request body. Evidence:
- [ ] New routes are closed until opened for a role (deny by default). Evidence:

## A02 Security Misconfiguration

- [ ] Production shows no stack traces or debug output to users. Evidence:
- [ ] No default or shared passwords; the database user cannot drop tables. Evidence:
- [ ] Security headers and cookie settings (Secure, HttpOnly, SameSite) are deliberate. Evidence:

## A03 Software Supply Chain Failures

- [ ] `npm audit --audit-level=high` runs in the pipeline and blocks the build. Evidence:
- [ ] The lockfile is committed and dependencies are pinned. Evidence:
- [ ] Each high or critical finding is fixed, or recorded here with why it does not apply and when you will look again. Evidence:

## A04 Cryptographic Failures

- [ ] Every page and API is served over HTTPS in production. Evidence:
- [ ] Passwords, if you store any, are hashed with bcrypt or Argon2 by a proven library. Evidence:
- [ ] Secrets live in environment variables, never in the repository; the secret scan is clean. Evidence:

## A05 Injection

- [ ] Every database query is parameterised; no SQL is built by joining strings with input. Evidence:
- [ ] Output is escaped by React; no `dangerouslySetInnerHTML` with user content. Evidence:

## A06 Insecure Design

- [ ] Workflow steps cannot be skipped or repeated by calling the API directly. Evidence:
- [ ] Limits exist where abuse is likely (sign-in attempts, request creation). Evidence:

## A07 Authentication Failures

- [ ] Authentication uses an established library, not your own code. Evidence:
- [ ] Sessions expire, and signing out ends the session on the server. Evidence:
- [ ] Sign-in gives the same message for an unknown account and a wrong password. Evidence:

## A08 Software or Data Integrity Failures

- [ ] Roles, prices, owners and states are decided on the server, never taken from the browser. Evidence:
- [ ] Every input is validated on the server with a schema. Evidence:

## A09 Security Logging and Alerting Failures

- [ ] Failed sign-ins and refused requests are logged with an ID and a time. Evidence:
- [ ] Logs hold no passwords, tokens or personal data. Evidence:

## A10 Mishandling of Exceptional Conditions

- [ ] Errors are handled centrally and return a clear status without internal details. Evidence:
- [ ] When something fails, the system refuses rather than allowing (fails closed). Evidence:

## Scan results

_The result of the secret scan and the dependency audit on the tested commit, and of an OWASP ZAP baseline scan of the running application if you ran one, with links to the pipeline runs and what you did about each finding._
