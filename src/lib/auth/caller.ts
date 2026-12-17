// Who is making a request. Every command receives the caller explicitly, so the rules about who
// may do what live in the domain layer and are tested without a browser.

export type Role = "organiser" | "department_approver" | "security" | "events_office";

export interface Caller {
  userId: string;
  role: Role;
  /** Set for organisers: the one club they act for. */
  clubId?: string;
  /** Set for department approvers. */
  departmentId?: string;
}

/**
 * The signed-in caller for an API request. Sign-in with Google (REQ-001, ADR-0003) is the first
 * story of sprint 2; until it lands there is no session, so every API call is refused with 401.
 * This keeps the API closed rather than trusting anything the client sends.
 */
export async function getCaller(): Promise<Caller | null> {
  return null;
}
