import { handleReport } from "@/lib/server/reports/submission";

export const runtime = "nodejs";
export const maxDuration = 10;

export async function POST(request: Request) {
  return handleReport(request, "recover");
}
