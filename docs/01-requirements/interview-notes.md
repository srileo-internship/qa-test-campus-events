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

_Date, who you spoke to and their role. Then each question and a short summary of the answer, numbered so you can refer to it later (Q1, Q2 …). End with what changed in your understanding and the follow-up questions it raised. Write facts, not impressions: "Up to 120 requests a day in exam weeks", not "they are busy"._

## Session 2

_Same structure as session 1. Start by confirming anything from session 1 you were unsure about. Ask for numbers wherever the answer could be measured: how many, how fast, how long, how often._

## Session 3

_Same structure. Use this session to close open questions and to check your understanding of the scope with the client. Delete this section's guidance and write "Not held" if you needed only two sessions._

## Contradictions and how they were resolved

_Stakeholders sometimes want different things. For each conflict you found: what each person said (with the question number), why both cannot be true, the question you asked to resolve it, and the agreed outcome. A strong entry shows that the resolution came from the client, not from your guess._

## Open questions

_Anything still unanswered, who can answer it and by when, and which requirement depends on it. If nothing is open, say so. Every open question should also appear as an assumption in `srs.md`._
