import { handleReport } from "../../../../lib/server/reports/submission";

export const runtime = "nodejs";
export const maxDuration = 30;
export function POST(request: Request) { return handleReport(request, "email"); }
