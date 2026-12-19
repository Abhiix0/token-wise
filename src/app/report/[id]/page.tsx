import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PublicReportView } from "@/components/report/public-report";
import { publicSummary } from "@/lib/results/report-summary";
import { loadReport } from "@/lib/server/reports/read-report";
import { reportOrigin, reportUrl } from "@/lib/server/reports/store";

type Props = { params: Promise<{ id: string }> };
export const dynamic = "force-dynamic";
const robots = { index: false, follow: false };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const result = await loadReport(id);
  const origin = reportOrigin();
  if (result.status !== "found" || !origin) return { title: "Cost report", robots };
  const url = reportUrl(origin, id);
  const image = new URL("/api/report-image/" + id, origin).href;
  const { title, description } = publicSummary(result.record.payload);
  return { title, description, robots, alternates: { canonical: url },
    openGraph: { type: "website", url, title, description, images: [{ url: image, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title, description, images: [image] } };
}

export default async function ReportPage({ params }: Props) {
  const { id } = await params;
  const result = await loadReport(id);
  if (result.status === "missing") notFound();
  const origin = reportOrigin();
  if (result.status === "unavailable" || !origin) return <section className="shell screen">
    <h1 className="screen-heading">Report temporarily unavailable</h1>
    <p>The saved report could not be loaded. Try again shortly.</p>
    <div className="actions"><a href={"/report/" + id} className="button">Try again</a><Link href="/optimizer">Analyze a workload</Link></div>
  </section>;
  return <PublicReportView report={result.record} url={reportUrl(origin, id)}/>;
}
