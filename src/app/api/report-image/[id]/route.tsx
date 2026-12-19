import { ImageResponse } from "next/og";
import { publicSummary } from "../../../../lib/results/report-summary";
import { loadReport } from "../../../../lib/server/reports/read-report";

export const runtime = "nodejs";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const result = await loadReport(id);
  if (result.status !== "found") return new Response(null, {
    status: result.status === "missing" ? 404 : 503, headers: { "Cache-Control": "no-store" },
  });
  const { title, description } = publicSummary(result.record.payload);
  return new ImageResponse(
    <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%", height: "100%",
      color: "#164b37", backgroundColor: "#f3f1eb", padding: 76, position: "relative", fontFamily: "serif" }}>
      <div style={{ position: "absolute", right: -120, top: -290, width: 800, height: 800, borderRadius: 500,
        backgroundColor: "#afd0de", opacity: .4 }}/>
      <div style={{ display: "flex", fontSize: 38 }}>TokenWise</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        <div style={{ display: "flex", fontSize: title.length > 44 ? 66 : 76, lineHeight: 1.12, maxWidth: 1000 }}>{title}</div>
        <div style={{ display: "flex", fontSize: 29, color: "#354842" }}>{description}</div>
      </div>
      <div style={{ display: "flex", color: "#354842", fontSize: 24 }}>Saved cost report · USD · Catalog {result.record.payload.catalogVersion}</div>
    </div>, { width: 1200, height: 630, headers: { "Cache-Control": "public, max-age=300, stale-while-revalidate=600" } });
}
