import { describe, expect, it } from "vitest";
import { parseRequestInput } from "@/lib/requests/rules";

const valid = {
  clubId: "6f1c9d2e-1b7a-4c3e-9a51-2d8f0e4b7c11",
  venueId: "0a2b4c6d-8e0f-4a1b-9c3d-5e7f9a1b3c5d",
  title: "Robotics club meet",
  description: "Monthly meeting of the robotics club to plan the line-follower contest entries.",
  eventDate: "2027-01-20",
  startsAt: "16:00",
  endsAt: "18:00",
  attendance: 40,
  outsideGuests: 0,
};

const fieldsOf = (input: Record<string, unknown>) => {
  const result = parseRequestInput(input);
  return result.ok ? {} : result.fields;
};

describe("request field rules (REQ-026)", () => {
  it("accepts a request that meets every rule", () => {
    expect(parseRequestInput(valid)).toEqual({ ok: true, value: valid });
  });

  it("accepts the boundaries: a 5- and a 100-character title, 50 and 1,000 characters of description, 07:00 to 22:00", () => {
    for (const input of [
      { ...valid, title: "Meets" },
      { ...valid, title: "x".repeat(100) },
      { ...valid, description: "d".repeat(50) },
      { ...valid, description: "d".repeat(1000) },
      { ...valid, startsAt: "07:00", endsAt: "22:00" },
      { ...valid, attendance: 1 },
      { ...valid, outsideGuests: 0 },
      { ...valid, eventDate: "2028-02-29" },
    ]) {
      expect(parseRequestInput(input).ok).toBe(true);
    }
  });

  it("refuses a title or description outside its length, with the message on that field", () => {
    expect(fieldsOf({ ...valid, title: "Meet" }).title).toBe("The title needs at least 5 characters.");
    expect(fieldsOf({ ...valid, title: "x".repeat(101) }).title).toBe("The title can have at most 100 characters.");
    expect(fieldsOf({ ...valid, description: "d".repeat(49) }).description).toBe("The description needs at least 50 characters.");
    expect(fieldsOf({ ...valid, description: "d".repeat(1001) }).description).toContain("at most 1,000");
  });

  it("refuses times outside 07:00 to 22:00 and an end that is not after the start", () => {
    expect(fieldsOf({ ...valid, startsAt: "06:59" }).startsAt).toContain("between 07:00 and 22:00");
    expect(fieldsOf({ ...valid, endsAt: "22:01" }).endsAt).toContain("between 07:00 and 22:00");
    expect(fieldsOf({ ...valid, startsAt: "18:00", endsAt: "18:00" }).endsAt).toBe("The end time must be after the start time.");
    expect(fieldsOf({ ...valid, startsAt: "9:30" }).startsAt).toContain("such as 09:30");
  });

  it("refuses attendance under 1, negative guests and fractions", () => {
    expect(fieldsOf({ ...valid, attendance: 0 }).attendance).toBe("Expected attendance must be at least 1.");
    expect(fieldsOf({ ...valid, outsideGuests: -1 }).outsideGuests).toBe("Outside guests cannot be negative.");
    expect(fieldsOf({ ...valid, attendance: 2.5 }).attendance).toBe("Attendance must be a whole number.");
  });

  it("accepts a coordinator only with a college address", () => {
    expect(parseRequestInput({ ...valid, coordinatorEmail: "k.rao@netravati.example" }).ok).toBe(true);
    expect(fieldsOf({ ...valid, coordinatorEmail: "k.rao@gmail.com" }).coordinatorEmail).toContain("@netravati.example");
  });

  it("refuses unknown fields by name, so a client cannot set the state or the slot", () => {
    expect(fieldsOf({ ...valid, state: "approved", slot: "[)" })).toEqual({
      state: "state cannot be set on a request.",
      slot: "slot cannot be set on a request.",
    });
  });

  it("names a missing field or a wrong type in plain words, never in library wording", () => {
    const withoutTitle: Partial<typeof valid> = { ...valid };
    delete withoutTitle.title;
    expect(fieldsOf(withoutTitle).title).toBe("Enter a title.");
    expect(fieldsOf({ ...valid, attendance: "40" }).attendance).toBe("Expected attendance must be a number.");
    expect(fieldsOf({ ...valid, title: 42 }).title).toBe("Enter a title.");
  });

  it("refuses a title made only of spaces", () => {
    expect(fieldsOf({ ...valid, title: "      " }).title).toBe("The title needs at least 5 characters.");
  });

  it("refuses a club or venue that is not an ID", () => {
    expect(fieldsOf({ ...valid, clubId: "robotics" }).clubId).toBe("Choose your club.");
    expect(fieldsOf({ ...valid, venueId: "" }).venueId).toBe("Choose a venue.");
  });

  it("refuses a malformed or impossible date", () => {
    expect(fieldsOf({ ...valid, eventDate: "20-01-2027" }).eventDate).toBe("Choose a real date, for example 2027-01-20.");
    expect(fieldsOf({ ...valid, eventDate: "2027-02-30" }).eventDate).toBe("Choose a real date, for example 2027-01-20.");
    expect(fieldsOf({ ...valid, eventDate: "2027-02-29" }).eventDate).toBe("Choose a real date, for example 2027-01-20.");
  });

  it("treats a blank coordinator from the form as no coordinator, and accepts none at all", () => {
    expect(parseRequestInput({ ...valid, coordinatorEmail: "   " })).toEqual({ ok: true, value: valid });
    expect(parseRequestInput(valid).ok).toBe(true);
  });

  it("refuses a body that is not an object, in plain words", () => {
    for (const body of [null, [], "a request", 42]) {
      expect(fieldsOf(body as never)).toEqual({ request: "Send the request as a JSON object with the event's details." });
    }
  });

  it("puts a missing start time on the start field, and does not blame the end time", () => {
    const withoutStart: Partial<typeof valid> = { ...valid };
    delete withoutStart.startsAt;
    expect(fieldsOf(withoutStart)).toEqual({ startsAt: "Enter the start time." });
  });

  it("puts an out-of-range start on the start field alone, without blaming a valid end", () => {
    expect(fieldsOf({ ...valid, startsAt: "23:00", endsAt: "10:00" })).toEqual({ startsAt: "The start time must be a time such as 09:30." });
    expect(fieldsOf({ ...valid, startsAt: "06:30", endsAt: "10:00" })).toEqual({ startsAt: "The start time must be between 07:00 and 22:00." });
  });

  it("names an unknown field even when it is called toString or __proto__", () => {
    expect({ ...fieldsOf({ ...valid, toString: "x" }) }).toEqual({ toString: "toString cannot be set on a request." });
    const withProto = JSON.parse(`{"__proto__": {"admin": true}, ${JSON.stringify(valid).slice(1)}`);
    const fields = fieldsOf(withProto);
    expect(Object.keys(fields)).toEqual(["__proto__"]);
    expect(Object.getOwnPropertyDescriptor(fields, "__proto__")?.value).toBe("__proto__ cannot be set on a request.");
  });
});
