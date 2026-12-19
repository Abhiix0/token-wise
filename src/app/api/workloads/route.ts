import { catalog } from "../../../lib/catalog/catalog";
import { getModel } from "../../../lib/catalog/queries";
import { withoutPrivateNotes } from "../../../lib/domain/analysis-snapshot";
import { createHandoffSchema } from "../../../lib/domain/handoff";
import { analyzeWorkloads } from "../../../lib/engine/analyze";
import { BodyTooLarge, readJson } from "../../../lib/server/request-body";

const handoff = createHandoffSchema(catalog.version, getModel);
const headers = { "Cache-Control": "no-store" };

export async function POST(request: Request) {
  let raw: unknown;
  try { raw = await readJson(request, 65_536); }
  catch (error) {
    return Response.json({ message: "Supply a valid reviewed workload configuration." },
      { status: error instanceof BodyTooLarge ? 413 : 400, headers });
  }
  const input = handoff.safeParse(raw);
  if (!input.success) return Response.json({ message: input.error.issues[0].message }, { status: 422, headers });
  const { workloads, optionsByWorkloadId } = input.data;
  const analysis = analyzeWorkloads(workloads, catalog, withoutPrivateNotes(optionsByWorkloadId));
  return Response.json({ version: 1, analysis }, { status: analysis.status === "invalid-input" ? 422 : 200, headers });
}
