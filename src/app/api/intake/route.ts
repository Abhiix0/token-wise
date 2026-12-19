import { handleIntake } from "../../../lib/server/intake-handler";

export const runtime = "nodejs";
export const maxDuration = 30;
export function POST(request: Request) { return handleIntake(request); }
