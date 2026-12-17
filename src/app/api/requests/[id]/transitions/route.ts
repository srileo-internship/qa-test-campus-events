import { getCaller } from "@/lib/auth/caller";
import { getPool } from "@/lib/db";
import { defaultToday, postTransition } from "@/lib/requests/handlers";
import { sqlApprovalRepository, sqlClearanceRepository, sqlSubmissionRepository } from "@/lib/requests/repository";

// POST moves a request through the workflow: submit, approve, send back and clear. See openapi.yaml.
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const pool = getPool();
  return postTransition({ getCaller, repo: sqlSubmissionRepository(pool), approvals: sqlApprovalRepository(pool), clearance: sqlClearanceRepository(pool), today: defaultToday })(request, id);
}
