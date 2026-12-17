# User interface

Purpose: the screens, flows and accessibility decisions for each role. Reviewed at gate G2.

## Roles and their goals

- Organiser: request a venue without walking around campus, and see where each request stands (REQ-002, REQ-003, REQ-011, REQ-014).
- Department approver and security: act on what waits at their step, quickly (REQ-006, REQ-007, REQ-008, REQ-028).
- Events office: see everything waiting, oldest first; give final approval for shared venues; block venues (REQ-010, REQ-016, REQ-024).
- Everyone signed in: the weekly calendar (REQ-015).

## Screens

| Screen | Role | Fields and actions | Empty, loading and error states | Stories |
| ------ | ---- | ------------------ | ------------------------------- | ------- |
| Request form, repeat weekly (CR-001; screen planned with the Request form, sprint 3) | Organiser | A Repeat weekly option with 2 to 8 weeks; a week list from the preview showing free, taken or too late, with a Skip box per week; Save series | A taken or late week shows its reason next to it and cannot be saved unless skipped | REQ-029 |
| My requests | Organiser | List with state, date, venue; filter by state; New request | Empty: "No requests yet" with the New request button; loading: skeleton rows; error: retry message | REQ-002, REQ-014 |
| Request form | Organiser | Title, venue, date, start, end, attendance, outside guests, description, coordinator email (shown when security is needed), equipment; Save draft, Submit | Field errors next to each field; venue taken shown next to the time fields; save in progress disables the buttons | REQ-002, REQ-003, REQ-004, REQ-005, REQ-009, REQ-023, REQ-026, REQ-027 |
| Request detail | All with access | Details, state, history with comments, security conditions; actions for the current step (approve, clear, send back, reject, cancel, copy) | Not visible: 404 page; action refused: message naming who may act next | REQ-008, REQ-011, REQ-012, REQ-013, REQ-028 |
| Waiting list | Approvers, security, events office | Grouped by step, oldest first, with waiting time; approve on behalf after 3 working days (office) | Empty: "Nothing is waiting for you"; error: retry | REQ-016, REQ-020 |
| Calendar | Everyone signed in | Week view, previous and next week | Empty week: "No approved events this week" | REQ-015 |
| Venues | Events office | Venue list with seats; block a venue for dates with a reason | Overlap with approved events listed before saving | REQ-024, REQ-025 |
| Next-day list | Estate office, events office | Tomorrow per venue with times and equipment; Print | Empty: "No events tomorrow" | REQ-022 |

## Flows

```mermaid
flowchart LR
  draft["Draft"] -->|"organiser submits"| submitted["Submitted"]
  submitted -->|"department approves"| dept["Department approved"]
  dept -->|"needs security"| sec["Security cleared"]
  dept -->|"classroom, no security"| approved["Approved"]
  sec -->|"classroom"| approved
  dept -->|"shared venue, no security"| office["Events office approves"]
  sec -->|"shared venue"| office
  office --> approved
  submitted -->|"send back"| changes["Changes requested"]
  dept -->|"send back"| changes
  changes -->|"organiser resubmits"| submitted
  submitted -->|"reject"| rejected["Rejected"]
```

## Validation and messages

Errors appear directly under the field they concern, in plain words ("End time must be after the start time"), linked with `aria-describedby` and announced with `role="alert"` (QR-005). A refused action shows one message at the top of the detail page naming who may act next. The server repeats every check.

## Accessibility

Every input has a visible label; the tab order follows the visual order; focus is always visible and moves to the first error after a failed submit; colour is never the only signal of a state (each state has a text label); contrast meets WCAG 2.1 AA (QR-003). All actions work with the keyboard, including the calendar's week navigation.

## Responsive behaviour

Below 600 pixels the form is one column, tables become stacked cards, and the calendar shows one day at a time with a day switcher, so nothing scrolls sideways at 360 pixels (QR-004).
