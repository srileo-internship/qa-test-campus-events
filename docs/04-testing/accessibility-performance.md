# Accessibility and performance report

Purpose: how accessible and how fast the main pages are, measured, with what you fixed and what remains. Reviewed at gate G5.

## Pages tested

The release has one page: the home page (`/`), which is still the template's. None of the screens in `docs/02-design/ui.md` exists yet (the request form, the lists, the calendar), because sign-in (#51) and the screens were not built in sprints 1 and 2. So the main workflow from start to end could not be tested with Lighthouse or the keyboard, and this report covers far less than QR-003 asks.

Tested: a production build (`npm run build`, `next start`, with PostgreSQL) of main at `82cfabc` before the fix and `3a5b4d2` after it, on a laptop, 17 Dec 2026. Lighthouse 12.8.2 from the command line with Chrome, mobile settings (simulated throttling, mobile screen) and the desktop preset.

## Lighthouse results

| Page | Device  | Performance | Accessibility | Best practices | Report |
| ---- | ------- | ----------- | ------------- | -------------- | ------ |
| `/` (before #72) | Mobile | 100 | 100 | 96 | [lighthouse/home-mobile-before.json](lighthouse/home-mobile-before.json) |
| `/` | Mobile  | 100 | 100 | 100 | [lighthouse/home-mobile.json](lighthouse/home-mobile.json) |
| `/` | Desktop | 100 | 100 | 100 | [lighthouse/home-desktop.json](lighthouse/home-desktop.json) |

Mobile timings: first contentful paint 0.8 s, largest contentful paint 1.9 s, total blocking time 0 ms, layout shift 0. Desktop: 0.2 s, 0.4 s, 0 ms, 0. SEO scored 100 on both. The reports are Lighthouse's JSON with the screenshots removed; open them at googlechrome.github.io/lighthouse/viewer.

These scores say little: the page is a heading, a paragraph and a link. They are a baseline to compare the real screens against, not evidence that the application meets QR-001 or QR-003.

## Manual accessibility checks

On the home page only, with Chromium:

- Keyboard: the first Tab reaches "Skip to main content", with a visible 3 px outline. Enter moves to `#main`, and the next Tab lands on the first link inside the main content, so the skip link works. The browser's focus moves to the target, but `document.activeElement` stays on the body because `<main>` has no `tabindex="-1"`; some screen readers announce the move only with it. Noted for the first screen, not logged as a defect, because the next Tab behaves correctly.
- Tab order: skip link, then the `/health` link, then back to the browser. Nothing can be reached only with a mouse.
- Zoom: at 200 percent (640 CSS pixels wide) nothing scrolls sideways.
- Language: `<html lang="en">` is set; there is one `h1`.
- Screen reader: not done. I did not run VoiceOver or NVDA; with no form there are no labels, errors or live messages to hear yet. It is the first check for the request form.
- Error messages announced and linked to their fields: not testable without the form. The API already returns each message on its field (TC-012, TC-046), which the form will need to show next to the field and link with `aria-describedby`.

The end-to-end tests run the skip-link check on desktop and mobile on every pull request (`tests/e2e/smoke.spec.ts`).

## Issues found and fixed

| Problem | Fix | Pull request | After |
| ------- | --- | ------------ | ----- |
| `GET /favicon.ico` answered 404 and logged a console error; best practices 96 on mobile (#69) | An application icon (`src/app/icon.svg`) that Next.js links from every page, and an end-to-end test that the linked icon loads | #72 | Best practices 100 on mobile and desktop; no console errors |

## Remaining issues

Against the quality requirements in `srs.md`:

- **QR-003 (WCAG 2.1 AA, keyboard alone, every story):** not met and not measurable. Only one page exists; the keyboard-only run of every story cannot be done without screens. Tracked by #51 and the screens planned for the next sprint (ui.md); the first acceptance test for the form must include a keyboard-only run and an automated check with no serious or critical violation.
- **QR-001 (2 seconds at peak, about 400 students opening the calendar):** not measured. The calendar (REQ-015) does not exist, and no load test was run. The single page's 1.9 s largest contentful paint on a throttled mobile is within 2 seconds but is not the measurement QR-001 asks for.
- **Skip link focus:** add `tabindex="-1"` to `<main>` with the first screen, and check the move with a screen reader.
- **Home page:** still the template's text ("Your project starts here"); it should say what the system is and lead each role to its screen once sign-in exists.
