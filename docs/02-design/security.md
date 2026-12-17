# Security design

Purpose: the threats to this system and where the design stops each one. Reviewed at gate G2.

## Assets

Approval decisions and their history (the audit record, QR-006), the venue calendar, organisers' and coordinators' email addresses, outside guest numbers, and the accounts of approvers and the events office.

## Roles and access

Organiser (own club), department approver (own department), security (requests that need clearance), events office (everything waiting; final approval of shared venues), estate office (next-day list), and the anonymous college website (public feed only). Every API call checks the role and the ownership of the record in the domain layer, never in the page alone.

## Trust boundaries

Browser to application (every input untrusted), application to database (parameterised SQL only), application to Google sign-in and the email service (outbound only), and the public feed (no sign-in; returns approved events only).

## Threats and mitigations

| ID   | Threat | Where | Mitigation | Verified by |
| ---- | ------ | ----- | ---------- | ----------- |
| T-01 | An organiser opens or edits another club's request by changing the ID in the URL (high likelihood, high impact) | JSON API, domain layer | Every query filters by the caller's club or step; 404 for records the caller may not see | Integration test per endpoint with a second club's user |
| T-02 | A department approver approves another department's request (medium, high) | Domain layer `transition()` | The approver's department must match the club's department | Unit tests on the transition table |
| T-03 | A request skips security clearance by editing guests after approval (medium, high) | Domain layer | `needs_security` is recomputed on every save; approvals clear when it changes from false to true | Unit test: add a guest after department approval |
| T-04 | Two submissions book the same slot (medium, high) | Database | Exclusion constraint (ADR-0004) | Concurrent integration test |
| T-05 | Sign-in with a non-college account (medium, high) | Auth.js callback | Reject unverified emails and any domain but @netravati.example | Integration test with a mocked provider |
| T-06 | Cross-site scripting through a title or description (medium, medium) | Pages | React escaping; no `dangerouslySetInnerHTML`; descriptions rendered as text | ESLint rule and an end-to-end test with markup in a title |
| T-07 | The public feed leaks waiting requests or guest details (low, high) | Public route | Query selects approved rows and five fields only | Integration test with waiting and rejected rows |
| T-08 | A secret is committed (low, high) | Repository | `.env` ignored, gitleaks in the pipeline, keys only in host settings | Pipeline secret scan |
| T-09 | A vulnerable dependency (medium, medium) | Build | `npm audit` in the pipeline, minor updates each sprint | Pipeline dependency audit |

## Input validation

One zod schema per command, shared by the form and the server; the server always validates, whatever the form did. Lengths, times and numbers as in REQ-026; unknown fields are refused. Errors return the Error schema with a message per field.

## Secrets and configuration

The database URL, the Google client secret, the Auth.js secret and the email key live in the host's environment settings; `.env.example` lists their names without values. Rotating a key means changing it at the host and redeploying.

## Logging

Each state change is in `request_events` (who, what, when). Application logs record request IDs and errors, never email addresses or comments. Failed sign-ins are logged with the domain only.
