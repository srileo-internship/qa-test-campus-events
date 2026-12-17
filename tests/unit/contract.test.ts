import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseRequestInput } from "@/lib/requests/rules";

// The contract (openapi.yaml) and the server must agree, or a client that validates against the
// contract sends requests the server refuses (#54, #55). These tests read the contract's own text.
const contract = readFileSync(new URL("../../docs/02-design/api/openapi.yaml", import.meta.url), "utf8");

function timePattern(field: "startsAt" | "endsAt"): RegExp {
  const match = new RegExp(`${field}: \\{ type: string, pattern: "([^"]+)"`).exec(contract);
  if (!match) throw new Error(`No pattern for ${field} in openapi.yaml`);
  return new RegExp(match[1]);
}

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

describe("the contract matches the server (REQ-026)", () => {
  it.each(["06:59", "07:00", "12:30", "21:59", "22:00", "22:01", "22:59", "00:00", "7:00", "24:00"])(
    "agrees with the server's start-time rule on %s",
    (time) => {
      // Judge the field alone: a start of 22:00 is a valid time even though no end can follow it.
      const result = parseRequestInput({ ...valid, startsAt: time, endsAt: "22:00" });
      const serverAcceptsField = result.ok || !("startsAt" in result.fields);
      expect(timePattern("startsAt").test(time)).toBe(serverAcceptsField);
    },
  );

  it.each(["06:59", "07:01", "22:00", "22:01", "23:00"])("agrees with the server on an end time of %s", (time) => {
    const server = parseRequestInput({ ...valid, startsAt: "07:00", endsAt: time }).ok;
    expect(timePattern("endsAt").test(time)).toBe(server);
  });

  it("does not offer equipment, which this release refuses (#55)", () => {
    const requestInput = contract.slice(contract.indexOf("    RequestInput:"), contract.indexOf("    TransitionInput:"));
    expect(requestInput).toContain("additionalProperties: false");
    expect(requestInput).not.toMatch(/^\s+equipment:/m);
    expect(parseRequestInput({ ...valid, equipment: [] })).toMatchObject({ ok: false, fields: { equipment: expect.any(String) } });
  });
});
