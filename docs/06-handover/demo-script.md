# Demo script

**Video:** not recorded. The release has no screens or sign-in, and production is not provisioned, so there is nothing a viewer could watch the system do yet. The program owner waived the video check for this test project. The script below is what the video will show once #51 and #77 are built; until then the same story runs on the API.

Purpose: a five-minute demo of the system for its users. Reviewed at gate G7.

## Audience and message

The events office and the heads of department. Message: one place for every request, the right approvals in the right order, and a hall can never be booked twice.

## Setup

A production build with PostgreSQL and the three migrations; seeded synthetic data: two clubs in CSE and ECE, Seminar Hall 1 (120 seats), a CSE classroom; one user per role. Until the screens exist the demo runs in a terminal with `curl` against `/api/requests` using a test session.

## Script

| Time | Step | What the audience sees |
| ---- | ---- | ---------------------- |
| 0:00 | The problem | The paper form and the double booking of INC-001, in one sentence |
| 0:30 | A club saves a draft for Seminar Hall 1, 10:00 to 12:00, 8 days ahead | The draft in the club's list |
| 1:00 | It submits | State "submitted"; the hall is held |
| 1:30 | A second club submits 11:00 to 13:00 | Refused: "The venue is taken at that time", on the start time |
| 2:00 | It tries 12:15 | Refused: inside the 30-minute gap. 12:30 is accepted |
| 2:30 | The CSE approver approves; security clears the 20:30 event | Each state in turn, the events office last for the shared hall |
| 3:30 | An ECE approver tries to open the CSE request | Not found: departments see only their own |
| 4:00 | A weekly series of 3 weeks with week 2 taken | Free, taken, free; save keeps weeks 1 and 3 |
| 4:30 | Close | What is next: sign-in and the screens |

## Recording notes

OBS Studio at 1080p, the terminal at 18 pt, one take per step and cut together; upload to YouTube unlisted and put the link at the top of this file.
