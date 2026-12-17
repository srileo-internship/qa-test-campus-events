# Interview notes

Purpose: the record of what you asked the client, what they answered and what you concluded. Reviewed at gate G1.

## Interview plan

Written in phase 0 from the client brief, before any session. Questions are grouped by stakeholder.
The six marked **high impact** decide the data model and the approval rules, so they are asked first
in session 1, whoever they are for; the rest follow in the order listed. Each high-impact question
also quotes the sentence of the client brief it comes from ("Brief:", from Ms Raghavan's message in
the portal, version of 17 Dec 2026) and names what its answer settles ("Decides:"). The other
questions are follow-ups and carry neither line.

### What I assume (to confirm, not to ask open-endedly)

- A1. One request is for one event in one venue on one date. A recurring club meeting would then be
  many requests.
- A2. "No two events in the same place at the same time" includes set-up and clearing time, because
  the estate office mentions it.
- A3. Only the events office can override a refusal; HoDs and security can only approve or reject.

### Where stakeholders may pull in different directions

- Prof. Chandran wants his signature to be enough for his department's events; Ms Raghavan says it
  should not be. The approval order is a scope decision only the client can make (Q1, Q2).
- Students want no walking around and quick answers; security wants advance notice and a named staff
  member in charge. A minimum notice period serves security but slows students (Q6, Q12).
- The cultural fest concentrates demand on the auditorium in one week, and the brief says people
  ignore the notice period. Whether the system enforces it or only warns changes the rules (Q7).

### Ms Deepa Raghavan, Events Coordinator (owner of the process)

1. Q1. Walk me through the last request that went wrong: who signed, in what order, and at which step
   did you find out the hall was taken?
   **High impact.** Brief: "Quite often it isn't, and by then everyone has already signed."
   Decides: where the venue check sits in the workflow (before or after approvals).
2. Q2. Which approvals are needed for which kind of event? For example, does a club meeting in a
   classroom need the same signatures as a guest lecture in the auditorium?
   **High impact.** Brief: "The HoDs feel their signature should be enough. I feel it shouldn't."
   Decides: the approval chain per event type, which is the core of the data model.
3. Q3. When a request changes after some people have approved it (date, venue, guest list), which
   approvals should still count, and which must be given again?
   **High impact.** Brief: "nobody knows whether the old signatures still count."
   Decides: which edits reset which approvals (the change rule).
4. Q4. How many requests do you handle in a normal week, and how many in fest week?
5. Q5. What should happen when two requests ask for the same venue and time: first come, first
   served, or do you decide?
   **High impact.** Brief: "two clubs both thought they had the seminar hall."
   Decides: the conflict rule and when a slot is held (on request or on approval).
6. Q6. What is the minimum notice period today, in days, and does it differ by venue or event size?
   **High impact.** Brief: "There is supposed to be a minimum notice period. People ignore it."
   Decides: the notice rule's value and whether it varies by venue.
7. Q7. When a request arrives inside the notice period, should the system refuse it, or warn and let
   you approve an exception?
   **High impact.** Brief: "requests arrive at the last minute."
   Decides: refuse versus warn-and-override, and who may override.
8. Q8. How long must approval records be kept for the audit, and who asks to see them?

### Prof. Ramesh Chandran, Head of Department (for the heads of department)

9. Q9. For which of your department's events do you expect your approval to be the only one needed?
   Can you give two examples from this semester?
10. Q10. How quickly do you usually approve a request, and what should happen if you are away for a
    week?

### Mr Mohan Kulkarni, Chief Security Officer

11. Q11. What are your rules for late events and outside guests: from what time is an event "late",
    and what do you need to know about each guest?
12. Q12. How many days' notice do you need for a late event or one with outside guests, and what
    crowd size changes your answer?
13. Q13. Who counts as the "staff member in charge", and must that person confirm it themselves?

### Sneha Iyer, cultural club secretary (student organiser)

14. Q14. What information do you have when you first ask for a venue, and what usually comes later
    (guest names, exact numbers)?
15. Q15. What would you want to be told while a request is waiting, and how: in the app, or by email
    or message?

### Mr Kiran Bhat, Estate office supervisor

16. Q16. How much set-up and clearing time does each venue need between events, and does it depend on
    the equipment requested?
17. Q17. Who blocks a venue for exams or repairs today, how far ahead, and what happens to approved
    events in that slot?
18. Q18. Where are venue capacities recorded today, and how often do they change?

### Open points for later

- The website team's request to show approved events publicly: which details may be public (club,
  title, time) and which may not (guest names, staff in charge)? To ask Ms Raghavan in session 2.
- Accessibility: the brief says students use phones and a couple of staff use only the keyboard. I
  will confirm which screens those staff use, so they are tested with the keyboard first.

## Session 1

17 Dec 2026, with Ms Deepa Raghavan (client, Events Coordinator), in the portal. Focus: the approval
rules, the booking rule and volumes.

- S1-Q1 · The double booking last month: who signed and when was it found? Both forms were signed by
  their HoDs before reaching the events office; she found out only when she checked the room
  register. She could not give the order of signatures.
- S1-Q2 · Which approvals does each kind of event need? A club meeting goes to its HoD and then to the
  events office; security for "some events", she was not sure which (followed up in S2-Q1 to Q3).
- S1-Q3 · Would she accept the HoD's approval alone? Not for the Main Auditorium or the seminar halls;
  a club meeting in a department's own classroom "is one thing" (conflict X1, settled in S3-Q13).
- S1-Q4 · Which approvals survive a change? If the date, time or venue changes, everyone signs again;
  a change of title or description keeps the signatures.
- S1-Q5 · Two requests for the same venue and time? First come, first served; the slot is held from
  submission, and freed at once when a request is rejected or cancelled.
- S1-Q6 · The notice period? "A week for most things", to be confirmed. Confirmed rule: 7 days, or
  14 days with outside guests (from her answer and the security rule in session 2).
- S1-Q7 · Late requests: refuse or allow exceptions? Refuse. She did not want exceptions decided by a
  HoD alone. (I recorded "no exceptions in release 1" in the SRS.)
- S1-Q8 · Volumes? About 60 requests a month (15 a week), up to 25 in the week before the fest.

What changed: the venue check must happen at submission, not at the end, because that is where the
double booking slipped through. Follow-ups raised: the security rules, the estate office's timings.

## Session 2

17 Dec 2026, Ms Raghavan speaking for security, the clubs and the estate office. Focus: security,
visibility, the workflow and the request form.

- S2-Q1 · Mr Kulkarni (security): anything ending after 19:00, and anything with outside guests, needs
  clearance.
- S2-Q2 · Sneha (clubs): clubs were told security matters only after 21:00, and guest lectures with
  one or two speakers did not go to security (conflict X2).
- S2-Q3 · Settled: clearance is needed when the event ends after 20:00, when any outside guest comes,
  or when expected attendance is above 200. Every other request skips security.
- S2-Q4 · Security may clear with free-text conditions ("must end by 21:30, two guards at the gate");
  the organiser and the events office see them.
- S2-Q5 · A request that needs clearance must name a faculty coordinator by college email; security
  will not clear it without one.
- S2-Q6 · Gap between events (Mr Bhat): not answered in this session (closed in S3-Q1).
- S2-Q7 · Venue blocking: the events office blocks a venue for a date range with a reason; nothing can
  be requested there on those dates.
- S2-Q8 · Notifications: in the app and by email, with any comment the approver wrote.
- S2-Q9 · Visibility: approved events on a weekly calendar for everyone signed in; waiting requests
  only for the organiser and the people who must approve them.
- S2-Q10 · Website: approved events of the next 30 days (title, club, venue, date, time); nothing
  about requests that are not approved.
- S2-Q11 · Gap, pressed: still not answered; closed in S3-Q1.
- S2-Q12 · Capacity: attendance may not exceed the seats. Main Auditorium 600, Open Air Theatre 1,000,
  Seminar Halls 1 and 2 120 each, department classrooms 60 each (four departments).
- S2-Q13 · Gap, asked again: not answered here; closed in S3-Q1 (30 minutes).
- S2-Q14 · Sign-in: college addresses ending in @netravati.example only; roles organiser, department
  approver, security, events office; each organiser belongs to one club, each club to one department.
- S2-Q15 · The request form: title, club, venue, date, start and end, attendance, outside guests,
  description. Limits confirmed later: title 5 to 100 characters, times between 07:00 and 22:00 with
  the end after the start, attendance at least 1, guests 0 or more, description 50 to 1,000.
- S2-Q16 · Stages: draft, submitted, department approved, security cleared (only when needed),
  approved; any approver can reject or send back, the organiser can cancel.
- S2-Q17 · Sent back: the organiser edits and resubmits; it returns to the step that asked, and
  earlier approvals stand.
- S2-Q18 · The events office's morning view: everything waiting, grouped by step, oldest first.

What changed: security is a conditional step, not a fixed one, and the conditions are part of the
request.

## Session 3

17 Dec 2026, Ms Raghavan for the estate office, security and the clubs. Focus: closing open points
and the quality needs.

- S3-Q1 · Gap (Mr Bhat): at least 30 minutes between one event's end and the next start in a venue.
- S3-Q2 · Attendance above the seats is refused.
- S3-Q3 · A rejection needs a reason of at least 20 characters; a rejected request cannot be
  resubmitted, but can be copied into a new draft.
- S3-Q4 · At most 5 requests waiting per club, so nobody block-books before the fest.
- S3-Q5 · If a department approver has not acted for 3 working days, the events office may approve
  on the department's behalf; the history shows it.
- S3-Q6 · The events office can cancel an approved event with a reason; the organiser is told at once.
- S3-Q7 · Each evening the estate office needs a printable list of the next day's approved events per
  venue, with times and equipment.
- S3-Q8 · Equipment: a projector, up to 4 microphones, stage lighting only in the Main Auditorium.
- S3-Q9 · An organiser can cancel any time before the start; within 48 hours is a late cancellation.
- S3-Q10 · Peak: about 400 students open the calendar at once when the fest schedule goes out, and up
  to 25 requests a day; everything should answer within about 2 seconds with no failures.
- S3-Q11 · Accessibility: keyboard only on every page, 360-pixel phones, WCAG 2.1 AA, errors next to
  the field and read out by screen readers.
- S3-Q12 · Audit: the full history of every request (state, who, comment, time), kept 5 years after
  the event, including cancelled and rejected requests.
- S3-Q13 · Settled X1 (below).

What changed: the quality requirements now have numbers, and the last conflict is closed.

## Contradictions and how they were resolved

- X1 · Prof. Chandran: once the HoD approves, the event is approved; Ms Raghavan: nothing is approved
  until the events office approves (S1-Q3). Both cannot hold for the same event. I asked the client to
  settle it (S3-Q13). Agreed by Ms Raghavan: an event in a department's own classroom is approved once
  its department approver (and security when needed) has approved; an event in a shared venue (Main
  Auditorium, Open Air Theatre, either seminar hall) also needs the events office's final approval,
  given last. Recorded as REQ-010.
- X2 · Mr Kulkarni: clearance for anything ending after 19:00 or with outside guests (S2-Q1); Sneha:
  clubs were told only after 21:00, and small guest lectures never went to security (S2-Q2). I asked
  the client to settle it (S2-Q3). Agreed by Ms Raghavan: clearance when the event ends after 20:00, has any outside
  guest, or expects more than 200 people. Recorded as REQ-007.

## Open questions

- QR-001's load shape: Ms Raghavan said "around 400 students open the calendar at once" and
  "within about two seconds" (S3-Q10). I did not ask whether that is 400 at the same moment or over
  an hour, nor for a percentile. To confirm at the first phase 2 meeting; the load test in QR-001
  depends on it.
- Exclusions not raised in the interviews (posters, calendar filters, approving several requests at
  once, a security summary page, recording actual attendance): to put to Ms Raghavan at the first
  phase 2 meeting and record her answer with the date.

- Whether a recurring club meeting can be one request (assumption A1 in the SRS), for Ms Raghavan at
  the start of phase 2. REQ-002 and the data model depend on it.
- Which working days count for the 3-day rule (A2), for Ms Raghavan in phase 2. REQ-020 depends on it.
- The priorities of the should stories (A4), to confirm with Ms Raghavan at the start of phase 2.
