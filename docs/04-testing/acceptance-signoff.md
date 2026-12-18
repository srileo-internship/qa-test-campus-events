# Acceptance sign-off

Purpose: the client's decision on whether the delivered system meets the agreed requirements, recorded after the acceptance session in the portal. Reviewed at gate G5.

## Session

17 Dec 2026, with Ms Deepa Raghavan of the events office (the client, an AI role) in the internship portal's acceptance session. The release was not deployed: sign-in and the screens are not built, so the client could not use it herself. I showed each criterion through the automated tests against PostgreSQL on main at `d26ab84` (before #68 and #72, which changed no behaviour she tested): what each test did, what went in and what came out. I took part as the developer.

## Acceptance tests

The client's tests and her results, as the portal exported them, unedited. The requirement IDs in the first column are mine.

| Requirement | Test | Result | Client's comment |
| ----------- | ---- | ------ | ---------------- |
| REQ-001 | The client signs in as an organiser, a department approver, security and the events office in turn; each sees only the menu for that role, and the organiser's page shows the club and its department. An address outside @netravati.example is refused. | Not accepted | Not accepted: sign-in is not built, so no role was shown and a non-college address was not refused. Logged as a defect. |
| REQ-026 | She submits a request with a 3-character title, an end time before the start, an event at 23:00, attendance 0 and a 20-character description; each is refused by the server with a message next to the field. A valid request is accepted. | Not accepted | Not accepted: only the description length limit (49 refused, 50 accepted) and a missing venue were shown; the title, end-before-start, 23:00 and attendance 0 checks were not. |
| REQ-003, REQ-006, REQ-007 | She takes a request that needs security through draft, submitted, department approved, security cleared and approved, and sees each state. A request that needs no security goes from department approved to approved without the security step. | Not accepted | Not accepted: draft to submitted and the security path were shown, but the client never accepted the full state sequence, and send-back and cancel states were not shown as a whole. |
| REQ-006 | As the CSE approver she does not see a request from a Mechanical club in her list, and opening it by its address and approving it is refused. | Not accepted | Not accepted: the ECE request was refused by address, but the approver's list screen is not built, so hiding it from the list could not be shown. |
| REQ-003 | She tries to submit for an event 5 days away (refused), one 10 days away with outside guests (refused) and one 15 days away with outside guests (accepted). | Accepted | Accepted: 6 days refused and 7 accepted without guests, 13 refused and 14 accepted with guests; boundaries were tested rather than the script's 5, 10 and 15 day examples. |
| REQ-004, REQ-027 | With Seminar Hall 1 booked from 10:00 to 13:00, she asks for 13:00 to 14:00 (refused, the slot is taken) and 13:30 to 15:00 (accepted). After the first request is cancelled, 11:00 to 12:00 is accepted. | Accepted | Accepted: clashes refused with the message on the start time, 15-minute gap refused and 30 minutes accepted, and the hall freed on rejection or cancellation. |
| REQ-005 | She asks for a seminar hall with 120 seats for 150 people; the request is refused and the venue's capacity is shown. | Accepted | Accepted: 120 seats accepted for 120 people, 150 refused, and the message shows the venue's 120 seats (corrected from partial). |
| REQ-028, REQ-011 | Security sends back a request the department has already approved. As the organiser she reads the comment, edits the description and resubmits; the request goes back to security, not to the department, and the department approval still shows. | Not accepted | Not accepted: only the department can send back, editing before resubmission is not built, and the client holds this item. |
| REQ-012 | On an approved request she changes only the description; it stays approved. She then changes the venue; it returns to submitted, all approvals are cleared, and the history still shows the old approvals. | Not accepted | Not shown: the change-after-approval rule belongs to REQ-012, which is failed and not built. |
| REQ-014 | As an organiser she cancels an approved event 3 days ahead; it shows as cancelled and the hall is free at once. She cancels another 24 hours ahead; it is recorded as a late cancellation. | Not accepted | Not shown: cancelling your own request (REQ-014) is failed and not built, so no late-cancellation recording was tested. |
| REQ-008 | As security she clears a request with the condition 'Must end by 21:30'; signed in as the organiser and then as the events office, she sees the condition on the request. | Not accepted | Not shown: written conditions on clearance (REQ-008) are failed and not built. |
| REQ-015 | Signed in as an organiser of a different club, she opens next week's calendar and sees only approved events with title, club, venue and time. A pending request for next week does not appear, and opening it by its address is refused. | Not accepted | Not shown: the weekly calendar (REQ-015) is failed and not built. |
| REQ-016 | As the events office she opens the waiting list: requests are grouped by the step they wait at, each shows how long it has waited, and the oldest come first. | Not accepted | Not shown: the grouped waiting list (REQ-016) is failed and not built. |
| REQ-017 | Following only the documentation and without signing in, the website team fetches the next 30 days of events; approved events appear with title, club, venue, date and time, and a pending request for next week does not. | Not accepted | Not shown: the 30-day website feed (REQ-017) is failed and not built. |

The portal's export, exactly as given:

```markdown
# Acceptance sign-off

Session: 2026-12-17 with the client (AI role) in the Srileo internship portal.

| Test | Result | Client note |
|---|---|---|
| The client signs in as an organiser, a department approver, security and the events office in turn; each sees only the menu for that role, and the organiser's page shows the club and its department. An address outside @netravati.example is refused. | Not accepted | Not accepted: sign-in is not built, so no role was shown and a non-college address was not refused. Logged as a defect. |
| She submits a request with a 3-character title, an end time before the start, an event at 23:00, attendance 0 and a 20-character description; each is refused by the server with a message next to the field. A valid request is accepted. | Not accepted | Not accepted: only the description length limit (49 refused, 50 accepted) and a missing venue were shown; the title, end-before-start, 23:00 and attendance 0 checks were not. |
| She takes a request that needs security through draft, submitted, department approved, security cleared and approved, and sees each state. A request that needs no security goes from department approved to approved without the security step. | Not accepted | Not accepted: draft to submitted and the security path were shown, but the client never accepted the full state sequence, and send-back and cancel states were not shown as a whole. |
| As the CSE approver she does not see a request from a Mechanical club in her list, and opening it by its address and approving it is refused. | Not accepted | Not accepted: the ECE request was refused by address, but the approver's list screen is not built, so hiding it from the list could not be shown. |
| She tries to submit for an event 5 days away (refused), one 10 days away with outside guests (refused) and one 15 days away with outside guests (accepted). | Accepted | Accepted: 6 days refused and 7 accepted without guests, 13 refused and 14 accepted with guests; boundaries were tested rather than the script's 5, 10 and 15 day examples. |
| With Seminar Hall 1 booked from 10:00 to 13:00, she asks for 13:00 to 14:00 (refused, the slot is taken) and 13:30 to 15:00 (accepted). After the first request is cancelled, 11:00 to 12:00 is accepted. | Accepted | Accepted: clashes refused with the message on the start time, 15-minute gap refused and 30 minutes accepted, and the hall freed on rejection or cancellation. |
| She asks for a seminar hall with 120 seats for 150 people; the request is refused and the venue's capacity is shown. | Accepted | Accepted: 120 seats accepted for 120 people, 150 refused, and the message shows the venue's 120 seats (corrected from partial). |
| Security sends back a request the department has already approved. As the organiser she reads the comment, edits the description and resubmits; the request goes back to security, not to the department, and the department approval still shows. | Not accepted | Not accepted: only the department can send back, editing before resubmission is not built, and the client holds this item. |
| On an approved request she changes only the description; it stays approved. She then changes the venue; it returns to submitted, all approvals are cleared, and the history still shows the old approvals. | Not accepted | Not shown: the change-after-approval rule belongs to REQ-012, which is failed and not built. |
| As an organiser she cancels an approved event 3 days ahead; it shows as cancelled and the hall is free at once. She cancels another 24 hours ahead; it is recorded as a late cancellation. | Not accepted | Not shown: cancelling your own request (REQ-014) is failed and not built, so no late-cancellation recording was tested. |
| As security she clears a request with the condition 'Must end by 21:30'; signed in as the organiser and then as the events office, she sees the condition on the request. | Not accepted | Not shown: written conditions on clearance (REQ-008) are failed and not built. |
| Signed in as an organiser of a different club, she opens next week's calendar and sees only approved events with title, club, venue and time. A pending request for next week does not appear, and opening it by its address is refused. | Not accepted | Not shown: the weekly calendar (REQ-015) is failed and not built. |
| As the events office she opens the waiting list: requests are grouped by the step they wait at, each shows how long it has waited, and the oldest come first. | Not accepted | Not shown: the grouped waiting list (REQ-016) is failed and not built. |
| Following only the documentation and without signing in, the website team fetches the next 30 days of events; approved events appear with title, club, venue, date and time, and a pending request for next week does not. | Not accepted | Not shown: the 30-day website feed (REQ-017) is failed and not built. |
```

## Open points

Accepted: 3 of 14 (notice periods, the venue clash with the gap, seats). Not accepted: 11.

| Test (requirement) | What is wrong | Issue | Plan |
| ------------------ | ------------- | ----- | ---- |
| Sign in by role (REQ-001) | Not built | #51 (critical) | First story of the next sprint; blocks release |
| Field refusals next to each field (REQ-026) | The rules are built and tested, but I showed only two of the five refusals and there is no form to show them next to their fields | #77 (major) | Show all five in the next session, on the form |
| The full state sequence (REQ-003, REQ-006, REQ-007) | Built, but shown only in parts; the client did not see one request go through every state | #78 (major) | Show it end to end on the deployed application |
| Another department's request not in the approver's list (REQ-006) | No waiting list | #57 (major) | Next sprint, after sign-in |
| Security sends back; the organiser edits and resubmits (REQ-028, REQ-011) | Only the department can send back; editing is not built | #88 (major); stories #14, #15 | Next sprint |
| Changes after approval (REQ-012) | Not built | #89 (major); story #15 | Next sprint, with CR-001's C1 (#47) |
| Cancelling and late cancellation (REQ-014) | Not built | #90 (major); story #17 | Next sprint, with CR-001's C2 (#47) |
| Clearance conditions (REQ-008) | Not built | #87 (major); story #11 | Next sprint |
| Weekly calendar (REQ-015) | Not built | #91 (major); story #18 | Next sprint |
| Grouped waiting list (REQ-016) | Not built | #57, story #19 | Next sprint |
| 30-day feed (REQ-017) | Not built | #92 (major); story #20 | Next sprint |

The client also said she does not remember agreeing that sign-in would move out of sprint 2. It is recorded in `CR-001-impact.md`; I will show her that record before the next session rather than assume she remembers it.

## Decision

**Not accepted**, 17 Dec 2026. The client accepted the three rules she could see working and held everything that needs sign-in or a screen. A second acceptance session follows once #51, the request form, #57 and #58 are delivered and the application is deployed.
