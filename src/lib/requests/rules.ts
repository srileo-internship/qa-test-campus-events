import { z } from "zod";

// The field rules every event request must meet (REQ-026). One schema, shared by the form and the
// server, so the browser and the API can never disagree about what is valid.

export const TIME = /^(?:[01]\d|2[0-2]):[0-5]\d$/;
export const OPENING = "07:00";
export const CLOSING = "22:00";
export const COLLEGE_DOMAIN = "@netravati.example";

const time = (label: string) =>
  z
    .string()
    .regex(TIME, `${label} must be a time such as 09:30.`)
    .refine((value) => value >= OPENING && value <= CLOSING, `${label} must be between ${OPENING} and ${CLOSING}.`);

export const requestInputSchema = z
  .object({
    clubId: z.uuid("Choose your club."),
    venueId: z.uuid("Choose a venue."),
    title: z.string().trim().min(5, "The title needs at least 5 characters.").max(100, "The title can have at most 100 characters."),
    description: z
      .string()
      .trim()
      .min(50, "The description needs at least 50 characters.")
      .max(1000, "The description can have at most 1,000 characters."),
    eventDate: z.iso.date("Choose the date of the event."),
    startsAt: time("The start time"),
    endsAt: time("The end time"),
    attendance: z.number().int("Attendance must be a whole number.").min(1, "Expected attendance must be at least 1."),
    outsideGuests: z.number().int("Outside guests must be a whole number.").min(0, "Outside guests cannot be negative."),
    coordinatorEmail: z
      .email("Enter the faculty coordinator's college email address.")
      .refine((value) => value.toLowerCase().endsWith(COLLEGE_DOMAIN), `The coordinator's address must end in ${COLLEGE_DOMAIN}.`)
      .optional(),
  })
  .strict()
  .refine((input) => input.endsAt > input.startsAt, { path: ["endsAt"], message: "The end time must be after the start time." });

export type RequestInput = z.infer<typeof requestInputSchema>;

export type FieldErrors = Record<string, string>;

/** Validate untrusted input; on failure, one message per field, as the API's Error schema has it. */
export function parseRequestInput(raw: unknown): { ok: true; value: RequestInput } | { ok: false; fields: FieldErrors } {
  const result = requestInputSchema.safeParse(raw);
  if (result.success) return { ok: true, value: result.data };
  const fields: FieldErrors = {};
  for (const issue of result.error.issues) {
    const key = issue.path.length ? issue.path.join(".") : "request";
    fields[key] ??= issue.message;
  }
  return { ok: false, fields };
}
