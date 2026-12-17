import { getCaller } from "@/lib/auth/caller";
import { getPool } from "@/lib/db";
import { getRequests, postRequest } from "@/lib/requests/handlers";
import { sqlRequestRepository } from "@/lib/requests/repository";

// GET lists the caller's club's requests; POST saves a draft (REQ-002). See openapi.yaml.
const deps = () => ({ getCaller, repo: sqlRequestRepository(getPool()) });

export const GET = (request: Request) => getRequests(deps())(request);
export const POST = (request: Request) => postRequest(deps())(request);
