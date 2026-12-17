import { z } from "zod";

// The field rules every event request must meet (REQ-026). One schema, shared by the form and the
// server, so the browser and the API can never disagree about what is valid. Every refusal has its
// own plain message on the field it concerns; no library wording reaches the user.

export const TIME = /^(?:[01]\d|2[0-2]):[0-5]\d$/;
export const OPENING = "07:00";
export const CLOSING = "22:00";
export const COLLEGE_DOMAIN = "@netravati.example";
export const TITLE_MIN = 5;
export const TITLE_MAX = 100;
export const DESCRIPTION_MIN = 50;
export const DESCRIPTION_MAX = 1000;
export const ATTENDANCE_MIN = 1;
/** Minutes the estate office needs between two events in one venue (REQ-027). */
export const VENUE_GAP_MINUTES = 30;

/** A time the form may send: HH:MM between opening and closing. */
export const isValidTime = (value: unknown): value is string =>
  typeof value === "string" && TIME.test(value) && value >= OPENING && value <= CLOSING;

const text = (missing: string, wrongType: string) =>
  z.string({ error: (issue) => (issue.input === undefined ? missing : wrongType) });

const wholeNumber = (missing: string, wrongType: string) =>
  z.number({ error: (issue) => (issue.input === undefined ? missing : wrongType) });

const id = (missing: string) => text(missing, missing).pipe(z.uuid(missing));

const time = (label: string, missing: string) =>
  text(missing, missing)
    .regex(TIME, `${label} must be a time such as 09:30.`)
    .refine((value) => value >= OPENING && value <= CLOSING, `${label} must be between ${OPENING} and ${CLOSING}.`);

/** An empty coordinator field from the form means "no coordinator", not an invalid address. */
const optionalCoordinator = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
  text("Enter the faculty coordinator's college email address.", "Enter the faculty coordinator's college email address.")
    .trim()
    .pipe(z.email("Enter the faculty coordinator's college email address."))
    .refine((value) => value.toLowerCase().endsWith(COLLEGE_DOMAIN), `The coordinator's address must end in ${COLLEGE_DOMAIN}.`)
    .optional(),
);

export const requestInputSchema = z
  .object({
    clubId: id("Choose your club."),
    venueId: id("Choose a venue."),
    title: text("Enter a title.", "Enter a title.")
      .trim()
      .min(TITLE_MIN, `The title needs at least ${TITLE_MIN} characters.`)
      .max(TITLE_MAX, `The title can have at most ${TITLE_MAX} characters.`),
    description: text("Enter a description.", "Enter a description.")
      .trim()
      .min(DESCRIPTION_MIN, `The description needs at least ${DESCRIPTION_MIN} characters.`)
      .max(DESCRIPTION_MAX, `The description can have at most ${DESCRIPTION_MAX.toLocaleString("en-IN")} characters.`),
    eventDate: text("Choose the date of the event.", "Choose the date of the event.").pipe(z.iso.date("Choose a real date, for example 2027-01-20.")),
    startsAt: time("The start time", "Enter the start time."),
    endsAt: time("The end time", "Enter the end time."),
    attendance: wholeNumber("Enter the expected attendance.", "Expected attendance must be a number.").int("Attendance must be a whole number.").min(ATTENDANCE_MIN, `Expected attendance must be at least ${ATTENDANCE_MIN}.`),
    outsideGuests: wholeNumber("Enter the number of outside guests.", "Outside guests must be a number.").int("Outside guests must be a whole number.").min(0, "Outside guests cannot be negative."),
    coordinatorEmail: optionalCoordinator,
  })
  .strict()
  .refine((input) => input.endsAt > input.startsAt, {
    path: ["endsAt"],
    message: "The end time must be after the start time.",
    // Compare only two valid times; a missing or malformed time already has its own message.
    when: (payload) => {
      const value = payload.value as { startsAt?: unknown; endsAt?: unknown };
      return isValidTime(value.startsAt) && isValidTime(value.endsAt);
    },
  });

export type RequestInput = z.infer<typeof requestInputSchema>;

export type FieldErrors = Record<string, string>;

/**
 * Validate untrusted input; on failure, one message per field, as the API's Error schema has it.
 * An unknown field is reported under its own name, so a client sees exactly what it may not send.
 */
export function parseRequestInput(raw: unknown): { ok: true; value: RequestInput } | { ok: false; fields: FieldErrors } {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return { ok: false, fields: { request: "Send the request as a JSON object with the event's details." } };
  }
  const result = requestInputSchema.safeParse(raw);
  if (result.success) return { ok: true, value: result.data };
  // A null-prototype object, so a field named toString or __proto__ is recorded like any other.
  const fields: FieldErrors = Object.create(null) as FieldErrors;
  const add = (key: string, message: string) => {
    if (!Object.hasOwn(fields, key)) fields[key] = message;
  };
  for (const issue of result.error.issues) {
    if (issue.code === "unrecognized_keys") {
      for (const key of issue.keys) add(key, `${key} cannot be set on a request.`);
      continue;
    }
    const key = issue.path.length ? issue.path.join(".") : "request";
    add(key, issue.message);
  }
  return { ok: false, fields };
}

export const COMMENT_MAX = 1000;

/** Characters as people count them: code points, so an emoji counts once, not twice. */
const characters = (value: string) => [...value].length;

/** Actions this release supports on POST /api/requests/{id}/transitions (openapi.yaml TransitionInput). */
export const transitionInputSchema = z.discriminatedUnion(
  "action",
  [
    z.object({ action: z.literal("submit") }).strict(),
    z.object({ action: z.literal("approve") }).strict(),
    z.object({ action: z.literal("clear") }).strict(),
    z
      .object({
        action: z.literal("send_back"),
        comment: z
          .string({ error: "Write what the organiser must change." })
          .trim()
          .min(1, "Write what the organiser must change.")
          .refine((value) => characters(value) <= COMMENT_MAX, `Keep the comment to ${COMMENT_MAX.toLocaleString("en-IN")} characters.`),
      })
      .strict(),
  ],
  { error: "This action is not available yet." },
);

export type TransitionInput = z.infer<typeof transitionInputSchema>;

/** Validate a transition body; on failure, one message per field, like the request fields. */
export function parseTransitionInput(raw: unknown): { ok: true; value: TransitionInput } | { ok: false; fields: FieldErrors } {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return { ok: false, fields: { action: "This action is not available yet." } };
  const result = transitionInputSchema.safeParse(raw);
  if (result.success) return { ok: true, value: result.data };
  const fields: FieldErrors = Object.create(null) as FieldErrors;
  for (const issue of result.error.issues) {
    const key = issue.code === "unrecognized_keys" ? issue.keys[0] : issue.path.length ? issue.path.join(".") : "action";
    if (!Object.hasOwn(fields, key)) fields[key] = issue.code === "unrecognized_keys" ? `${key} cannot be sent with this action.` : issue.message;
  }
  return { ok: false, fields };
}
