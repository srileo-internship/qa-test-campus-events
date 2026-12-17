# Software requirements specification

Purpose: what the system must do and how well, agreed with the client and testable. Reviewed at gate G1 and used by every gate after it.

## Purpose

The Campus Events Office of Netravati College of Engineering (fictional) books every campus event on paper: a club walks a form to its head of department, sometimes to security, then to the events office, and only then is the room register checked. Clubs lose days walking the form round, approvers cannot see where a request is stuck, and two clubs were once given the same hall. The system replaces the paper form with one online request that the right people approve in the agreed order, and refuses a second booking of the same venue at the same time.

## Scope

The first release covers:

- signing in with a college email address, with four roles (organiser, department approver, security, events office);
- creating, submitting, editing, cancelling and copying event requests, with field rules, the notice period, venue capacity, the 30-minute gap and the per-club limit;
- the approval workflow: department approval, security clearance when needed, final approval by the events office for shared venues, sending back for changes and rejection;
- a weekly calendar of approved events, the events office's waiting list, the estate office's next-day list, venue blocking, notifications and a public read-only list of approved events for the college website.

### Roles and permissions

| Role | May | May not | Stories |
| ---- | --- | ------- | ------- |
| Organiser (one club) | create, edit, submit, cancel and copy their club's requests; see their club's requests and the calendar | see other clubs' waiting requests; approve anything | REQ-001 to REQ-005, REQ-011, REQ-014, REQ-015, REQ-023, REQ-026, REQ-027 |
| Department approver (one department) | approve, reject or send back requests from their department's clubs; approving several at once is excluded (see Exclusions) | see or act on another department's requests | REQ-006, REQ-012, REQ-013 |
| Security | clear with conditions, reject or send back requests that need clearance | act on requests that do not need clearance | REQ-007, REQ-008, REQ-009 |
| Events office | final approval for shared venues; approve on a department's behalf after 3 working days; cancel approved events; block venues; see every waiting request | edit a club's request | REQ-010, REQ-016, REQ-019 to REQ-022, REQ-024 |
| College website (no sign-in) | read approved events of the next 30 days | read anything else | REQ-017 |

### Workflow states

| State | Entered when | Who moves it on | Stories |
| ----- | ------------ | --------------- | ------- |
| Draft | the organiser saves | the organiser submits it | REQ-002, REQ-026 |
| Submitted | the organiser submits, or a date, time or venue change clears approvals | the department approver | REQ-003, REQ-004, REQ-012, REQ-027 |
| Department approved | the department approver approves | security, when clearance is needed; otherwise the events office for a shared venue, or it becomes approved | REQ-006, REQ-007 |
| Security cleared | security clears it (with optional conditions) | the events office for a shared venue; otherwise it becomes approved | REQ-007, REQ-008 |
| Approved | the last required approval is given | the events office may cancel it; the organiser may cancel it | REQ-010, REQ-021 |
| Changes requested | any approver sends it back with a comment | the organiser resubmits; it returns to the step that asked | REQ-011 |
| Rejected | any approver rejects it with a reason | nobody; the organiser may copy it into a new draft | REQ-013 |
| Cancelled | the organiser or the events office cancels it | nobody | REQ-014, REQ-021 |

Allowed transitions (every other move is refused with a message saying who may act next, and the
attempt is not recorded as a change of state):

- Draft → Submitted (organiser)
- Submitted → Department approved, Changes requested or Rejected (department approver; or the events
  office after 3 working days, REQ-020)
- Department approved → Security cleared, Changes requested or Rejected (security, when clearance is
  needed)
- Department approved or Security cleared → Approved (automatic for a department classroom; the
  events office for a shared venue, REQ-010)
- Changes requested → the step that asked (organiser resubmits, REQ-011)
- Any state before the event starts → Cancelled (organiser, REQ-014); Approved → Cancelled (events
  office, REQ-021)
- Submitted or later → Submitted (when the date, time or venue changes, REQ-012)

## Stakeholders

| Stakeholder | Role | What they need | Influence |
| ----------- | ---- | -------------- | --------- |
| Ms Deepa Raghavan | Events Coordinator, client | one place for every request, no double bookings, a view of where each request is stuck | High: decides scope and settles conflicts |
| Prof. Ramesh Chandran | Head of Department, CSE, for the HoDs | quick approval of his department's events in their own classroom | Medium |
| Mr Mohan Kulkarni | Chief Security Officer | clearance for late events, outside guests and large crowds, with a named faculty coordinator | Medium: can block events |
| Sneha Iyer | Cultural club secretary, for the organisers | no walking round campus, status of every request, notifications | Low, but the largest user group |
| Mr Kiran Bhat | Estate office supervisor | correct capacities, 30 minutes between events, a next-day list, blocked venues | Medium |
| College website team | Publishes approved events | a read-only list without signing in | Low |
| Students and staff (not users) | Attend events | an accurate public calendar | Low |

## User stories

Priorities are those the client's answers imply (must: the client said it is required; should: the client wants it but the release works without it). They are to be confirmed with Ms Raghavan at the start of phase 2 (assumption A4).

REQ-001 · As an organiser, approver, security officer or events office member, I want to sign in with my college email address, so that only college staff and students can use the system.

Priority: must · Source: interview notes S2-Q14

Acceptance criteria:

- Given a user with an address ending in @netravati.example, when they sign in, then they reach the screens of their role.
- Given a user with any other address, when they try to sign in, then they are refused with a message that only college addresses may sign in.

REQ-002 · As an organiser, I want to save a draft request with the event's details, so that I can finish it before I submit.

Priority: must · Source: interview notes S2-Q15

Acceptance criteria:

- Given a title, club, venue, date, start and end times, attendance, outside guests and a description that meet REQ-026, when I save, then the draft is saved and only I and nobody else can see it.
- Given a draft with no venue, when I save, then it is refused with a message next to the venue field.

REQ-003 · As an organiser, I want to submit my draft for approval, so that the approvers can act on it.

Priority: must · Source: interview notes S1-Q6, S1-Q7

Acceptance criteria:

- Given an event at least 7 days away with no outside guests, when I submit, then the request becomes submitted.
- Given an event 10 days away with 2 outside guests, when I submit, then it is refused because events with outside guests need 14 days' notice.
- Given an event 5 days away, when I submit, then it is refused with the notice rule in the message.

REQ-004 · As an organiser, I want my venue and time to be held as soon as I submit, so that no other club can take the same slot.

Priority: must · Source: interview notes S1-Q5

Acceptance criteria:

- Given a submitted request for Seminar Hall 1 from 10:00 to 12:00, when another club submits Seminar Hall 1 from 11:00 to 13:00, then the second request is refused because the venue is taken.
- Given a held slot, when its request is rejected or cancelled, then the slot is free again at once.

REQ-005 · As an organiser, I want expected attendance to fit the venue, so that the event is safe.

Priority: must · Source: interview notes S3-Q2

Acceptance criteria:

- Given Seminar Hall 1 with 120 seats, when I enter attendance 120, then it is accepted.
- Given the same venue, when I enter attendance 150, then the request is refused with the venue's capacity in the message.

REQ-006 · As a department approver, I want to approve or reject requests from my own department's clubs, so that my department's events go ahead quickly.

Priority: must · Source: interview notes S1-Q2, S1-Q3

Acceptance criteria:

- Given a submitted request from a CSE club, when the CSE approver approves it, then it moves to the next step.
- Given a request from an ECE club, when the CSE approver opens the waiting list, then the request is not shown, and opening it by address is refused.

REQ-007 · As a security officer, I want requests that need my clearance to reach me before they can be approved, so that late events, outside guests and large crowds are checked.

Priority: must · Source: interview notes S2-Q1 to S2-Q3

Acceptance criteria:

- Given a request ending at 20:30, or with 1 outside guest, or with attendance of 250, when the department approves it, then it waits for security clearance.
- Given a request ending at 19:30 with no outside guests and 80 people, when the department approves it, then it skips the security step.
- Given a request waiting for security, when anyone but security tries to clear it, then it is refused.

REQ-008 · As a security officer, I want to clear a request with written conditions, so that the organiser knows what I require.

Priority: must · Source: interview notes S2-Q4

Acceptance criteria:

- Given a request waiting for security, when I clear it with the condition 'Must end by 21:30, two guards at the gate', then the organiser and the events office see that text on the request.
- Given an organiser, when they try to edit the security conditions, then it is refused.

REQ-009 · As a security officer, I want every request that needs my clearance to name a faculty coordinator, so that I know who is in charge.

Priority: should · Source: interview notes S2-Q5

Acceptance criteria:

- Given a request that needs security clearance with a coordinator address ending in @netravati.example, when it is submitted, then it is accepted.
- Given the same request with no coordinator, when it is submitted, then it is refused with a message next to the coordinator field.

REQ-010 · As the events office, I want to give the final approval for events in shared venues, so that no hall is used without the office knowing.

Priority: must · Source: interview notes S3-Q13

Acceptance criteria:

- Given a request for the CSE classroom approved by the CSE approver (and security when needed), when the last of those approves, then the request is approved.
- Given a request for the Main Auditorium, the Open Air Theatre or a seminar hall, when the department and security have approved, then it waits for the events office and is not yet approved.

REQ-011 · As an organiser, I want to fix a request that was sent back for changes and resubmit it, so that I do not have to start again.

Priority: must · Source: interview notes S2-Q17

Acceptance criteria:

- Given a request sent back by security with a comment, when I edit and resubmit it, then it returns to security and the department approval still stands.
- Given a request sent back, when I resubmit it without any edit, then it is refused with the approver's comment shown.

REQ-012 · As an approver, I want earlier approvals to be cleared when the date, time or venue changes, so that nobody approves an event they never saw.

Priority: must · Source: interview notes S1-Q4

Acceptance criteria:

- Given a request approved by its department, when the organiser changes the venue, then every approval is cleared and the request is submitted again.
- Given the same request, when the organiser changes only the title, then the approvals stay.
- Given a weekly series approved as a whole, when the organiser changes the venue of week 3 only, then only week 3 goes back for approval and the other weeks stay approved (CR-001, C1; not built yet, #47).

REQ-013 · As an approver, I want to reject a request with a reason, so that the club knows why.

Priority: should · Source: interview notes S3-Q3

Acceptance criteria:

- Given a waiting request, when I reject it with a reason of at least 20 characters, then it is rejected and the organiser sees the reason.
- Given a reason of 10 characters, when I reject, then it is refused.
- Given a rejected request, when the organiser tries to resubmit it, then it is refused, and they are offered a copy as a new draft.

REQ-014 · As an organiser, I want to cancel my own request before the event starts, so that the venue is freed.

Priority: must · Source: interview notes S3-Q9

Acceptance criteria:

- Given an event 3 days away, when I cancel, then it is cancelled and the venue is free.
- Given an event starting in 30 hours, when I cancel, then it is cancelled and recorded as a late cancellation.
- Given an event that has started, when I try to cancel, then it is refused.
- Given a weekly series, when the organiser cancels week 2 only, then week 2 is cancelled and its venue freed, the other weeks stay, and a cancellation within 48 hours of week 2's start is recorded as late for that week (CR-001, C2; not built yet, #47).

REQ-015 · As any signed-in user, I want to see a weekly calendar of approved events, so that I know what is on.

Priority: must · Source: interview notes S2-Q9

Acceptance criteria:

- Given approved and waiting requests this week, when I open the calendar, then I see each approved event's title, club, venue and time, and no waiting request.
- Given an organiser, when they open a waiting request of another club by its address, then it is refused unless they must approve it.

REQ-016 · As the events office, I want to see every waiting request grouped by the step it waits at, oldest first, so that I can chase the oldest ones.

Priority: must · Source: interview notes S2-Q18

Acceptance criteria:

- Given requests waiting at department, security and events office steps, when I open the waiting list, then they are grouped by step, oldest first, each with how long it has waited.
- Given a department approver, when they open the events office list, then it is refused.

REQ-017 · As the college website, I want to fetch the approved events of the next 30 days without signing in, so that the public sees what is on.

Priority: must · Source: interview notes S2-Q10

Acceptance criteria:

- Given approved events in the next 30 days, when the website calls the public interface, then it receives title, club, venue, date and time for each.
- Given a waiting or rejected request, when the website calls it, then that request is never returned, and no guest or coordinator details appear.

REQ-018 · As an organiser, I want to be told in the app and by email when my request changes state, so that I can act at once.

Priority: should · Source: interview notes S2-Q8

Acceptance criteria:

- Given my request is sent back with a comment, when the approver saves, then I see a notice in the app and receive an email with the comment.
- Given a request of another club changes, when it changes, then I receive nothing.

REQ-019 · As the events office, I want each club to have at most 5 requests waiting at once, so that no club block-books the halls before the fest.

Priority: should · Source: interview notes S3-Q4

Acceptance criteria:

- Given a club with 4 waiting requests, when it submits another, then it is accepted.
- Given a club with 5 waiting requests, when it submits a sixth, then it is refused with the limit in the message.
- Given a club with 4 waiting requests, when it submits a 6-week series, then it is accepted, because a series counts as one request towards the limit (CR-001, C4; not built yet, #47).

REQ-020 · As the events office, I want to approve on a department's behalf when its approver has not acted for 3 working days, so that requests do not stall.

Priority: should · Source: interview notes S3-Q5

Acceptance criteria:

- Given a request waiting at its department for 3 working days, when the events office approves it, then it moves on and the history shows the office approved for the department.
- Given a request waiting for 2 working days, when the office tries, then it is refused.

REQ-021 · As the events office, I want to cancel an approved event with a reason, so that an unexpected exam can take the hall.

Priority: should · Source: interview notes S3-Q6

Acceptance criteria:

- Given an approved event, when the office cancels it with a reason, then it is cancelled and the organiser is told at once.
- Given an organiser, when they try to cancel another club's event, then it is refused.

REQ-022 · As the estate office, I want a printable list each evening of the next day's approved events per venue, so that we can prepare every venue.

Priority: should · Source: interview notes S3-Q7

Acceptance criteria:

- Given approved events tomorrow, when I open the next-day list, then each venue shows its events with start and end times and the equipment asked for, ready to print.
- Given an organiser, when they open the next-day list, then it is refused.

REQ-023 · As an organiser, I want to ask for equipment with my request, so that the venue is ready.

Priority: should · Source: interview notes S3-Q8

Acceptance criteria:

- Given any venue, when I ask for a projector and 4 microphones, then it is accepted.
- Given the Seminar Hall, when I ask for stage lighting, then it is refused, because stage lighting exists only in the Main Auditorium; 5 microphones are refused anywhere.

REQ-024 · As the events office, I want to block a venue for a date range with a reason, so that exams and repairs are respected.

Priority: should · Source: interview notes S2-Q7

Acceptance criteria:

- Given Seminar Hall 2 blocked from 2 to 6 March for exams, when a club requests it on 4 March, then the request is refused with the reason.
- Given an organiser, when they try to block a venue, then it is refused.
- Given an approved weekly series in Seminar Hall 2, when the events office blocks the hall for a date that one week falls on, then that week is flagged to the club, the estate office and the events office instead of staying on the calendar as if it goes ahead (CR-001, C5; not built yet, #47).

REQ-025 · As an organiser, I want to choose from the college's bookable venues with their capacities, so that I pick a hall that fits.

Priority: should · Source: interview notes S2-Q12

Acceptance criteria:

- Given the venue list, when I choose a venue, then I see the 8 bookable venues with their seats: Main Auditorium 600, Open Air Theatre 1,000, Seminar Halls 1 and 2 120 each, and the CSE, ECE, MECH and CIVIL classrooms 60 each.
- Given a venue that is not on the list, when a request names it, then it is refused.
REQ-026 · As the events office, I want every request's fields checked against the agreed limits, so that approvers never see an incomplete or impossible request.

Priority: must · Source: interview notes S2-Q15

Acceptance criteria:

- Given a title of 5 to 100 characters, start and end between 07:00 and 22:00 with the end after the start, attendance of at least 1, outside guests of 0 or more and a description of 50 to 1,000 characters, when the organiser saves, then the request is accepted.
- Given an end time before the start time, when the organiser saves, then it is refused with the message next to the end time field.
- Given a description of 49 characters, when the organiser saves, then it is refused with a message next to the description.

REQ-027 · As the estate office, I want at least 30 minutes between events in the same venue, so that we can clear and set up the room.

Priority: must · Source: interview notes S3-Q1

Acceptance criteria:

- Given a submitted request for Seminar Hall 1 ending at 12:00, when another club submits Seminar Hall 1 from 12:30, then it is accepted.
- Given the same request, when another club submits Seminar Hall 1 from 12:15, then it is refused, because 30 minutes must pass between events in one venue.
REQ-028 · As an approver, I want to send a request back with a comment asking for changes, so that the club can fix it instead of starting again.

Priority: must · Source: interview notes S2-Q16, S2-Q17

Acceptance criteria:

- Given a request waiting at my step, when I send it back with the comment "Add the faculty coordinator", then it moves to changes requested and the organiser sees my comment.
- Given a request waiting at another approver's step, when I try to send it back, then it is refused.
- Given an empty comment, when I send a request back, then it is refused with a message next to the comment field.
REQ-029 · As an organiser, I want to request the same venue and time every week for up to 8 weeks as one request with one set of approvals, so that a weekly club meeting does not need eight forms.

Priority: must · Source: change request CR-001 (#42)

Acceptance criteria:

- Given a free venue on every week, when I ask for 8 weekly meetings, then the preview shows 8 free weeks and I can submit them as one series.
- Given one week that clashes with another booking, when I preview, then that week is marked taken and I can skip it; when I submit without skipping it, then that week is refused and the others are not saved either.
- Given 9 weeks, when I preview, then it is refused: a series has at most 8 weeks.

## Quality requirements

- QR-001 · Performance at peak: when about 400 students open the calendar at once in fest week and up to 25 requests arrive in a day, every page answers within 2 seconds and no request fails. Measured with a load test of 400 simultaneous calendar requests against the deployed application. Figures as the client stated them in S3-Q10; the load shape and percentile are to be confirmed (see Open questions in the interview notes).
- QR-002 · Volumes: the system handles about 60 requests a month (15 a week) and up to 25 in the week before the fest, for 4 departments and about 35 clubs. Measured by seeding these volumes in the test database. (S1-Q8)
- QR-003 · Accessibility: every page meets WCAG 2.1 AA and works with the keyboard alone, including the request form and the calendar. Measured with an automated accessibility check that must report no serious or critical violation on any page, and a manual keyboard-only run of every story, which must complete without a mouse. (S3-Q11)
- QR-004 · Phones: every page works on a screen 360 pixels wide without sideways scrolling. Measured in the browser's device view and on one real phone. (S3-Q11)
- QR-005 · Form errors: every refused field shows its message next to the field, and screen readers announce it. Measured with a screen reader on the request form: every one of the field errors in REQ-026 must be announced, 100% of them. (S3-Q11)
- QR-006 · Audit history: every change of state is recorded with who did it, any comment and the time, and kept for 5 years after the event; nothing is deleted earlier, including cancelled and rejected requests. Measured by a test that changes a request through every state and reads its history. (S3-Q12)

## Constraints

- The reference stack of the program's Full-Stack track: TypeScript, Next.js, Node.js 22 and PostgreSQL (program rules).
- Free hosting tiers only, as the program requires; a sleeping free tier may slow the first request (see risk R-03).
- One developer, a fixed 12-week calendar, and gates that open one phase at a time (program rules).
- Sign-in only with college addresses ending in @netravati.example (client, S2-Q14).

## Assumptions

- A1 · One request is for one event in one venue on one date; a recurring club meeting is several requests. Check: ask Ms Raghavan in phase 2; if wrong, add repetition, which changes the data model.
- A2 · Working days for the 3-day rule are Monday to Friday, excluding college holidays the events office enters. Check with the client; if wrong, the rule's calculation changes.
- A3 · Times are college local time (India Standard Time) and nobody books across midnight. Check with the client; if wrong, the 07:00 to 22:00 rule needs rewording.
- A4 · The priorities in this document are the ones the client meant. Check with Ms Raghavan at the start of phase 2; a "should" that is really a "must" moves into sprint 1.
- A6 · Approvers' waiting lists and request pages need no faster target than QR-001. Not discussed with the client; to confirm at the first phase 2 meeting. If they need more, a quality requirement for those pages is added.
- A7 · College staff and students all have Google accounts on @netravati.example (ADR-0003). Check with Ms Raghavan in phase 2; if not, sign-in changes to email links.
- A8 · A change to one week of a series resets approval for that week only (CR-001, C1).
- A9 · A series counts as one request towards the limit of 5 waiting per club (CR-001, C4).
- A10 · A venue block added after approval flags the weeks it covers to the club, the estate office and the events office (CR-001, C5).
- A5 · Emails can be sent from a free service within its daily limit (about 60 requests a month means a few hundred emails). Check the provider's limit in phase 2; if too low, emails become a daily digest. This is the weakest assumption.

## Exclusions

- Repeating events (a weekly club meeting as one request): not asked for; each meeting is a request (see A1).
- Payments or venue fees: the client did not mention any.
- Posters, recording actual attendance, calendar filters, a security summary page and approving several requests at once: not raised in the interviews; to be offered to the client as later ideas, not in this release.
- A mobile app: the web pages work on phones (QR-004).
- Room equipment beyond projector, microphones and stage lighting: the client listed only these (S3-Q8).

## Glossary

| Term | Meaning |
| ---- | ------- |
| Organiser | A club member who creates and submits requests for one club. |
| Department approver | A member of staff who approves requests from their department's clubs. |
| Shared venue | The Main Auditorium, the Open Air Theatre and Seminar Halls 1 and 2: venues that need the events office's final approval. |
| Department classroom | One bookable classroom per department (CSE, ECE, MECH, CIVIL). |
| Security clearance | Approval by security, needed when an event ends after 20:00, has any outside guest or expects more than 200 people. |
| Notice period | At least 7 days between submitting and the event, or 14 days with outside guests. |
| Late cancellation | A cancellation within 48 hours of the event's start. |
| Faculty coordinator | The member of staff named on a request that needs security clearance. |
- Given an organiser account, when it is created, then it belongs to exactly one club, and that club to one department; an organiser without a club is refused.
