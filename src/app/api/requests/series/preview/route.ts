import { getCaller } from "@/lib/auth/caller";
import { getPool } from "@/lib/db";
import { defaultToday, postSeries } from "@/lib/requests/handlers";
import { sqlSeriesRepository } from "@/lib/requests/repository";

// POST previews each week of a series as free, taken or too late (CR-001, REQ-029). See openapi.yaml.
export const POST = (request: Request) => postSeries({ getCaller, repo: sqlSeriesRepository(getPool()), today: defaultToday }, "preview")(request);
