"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { FormEvent, MouseEvent } from "react";
import type { AnalysisSnapshot } from "@/lib/domain/analysis-snapshot";
import { deliveryState, reportReceipt } from "@/lib/domain/public-report";
import type { ReportIntent, ReportReceipt } from "@/lib/domain/public-report";
import { conversionState } from "@/lib/results/presentation";
import { ShareButton } from "@/components/report/share-button";

const titles = {
  "save-report": "Save report", consultation: "Request a Meterline consultation",
  "price-drop": "Tell me when prices drop for my stack",
};
const emailCopy = {
  none: "", accepted: "The email provider accepted the message. Inbox delivery is unconfirmed.",
  pending: "Email is pending. Your public link is ready.",
  sending: "Email is being processed. Your public link is ready.",
  failed: "Email could not be sent. Your public link is ready.",
  ambiguous: "Email acceptance could not be confirmed. Your public link is ready.",
  limited: "Email recovery reached its limit. Your public link is ready.",
  unconfigured: "Email service is unavailable. Your public link is ready.",
};

export function ReportActions({ snapshot, enabled }: { snapshot: AnalysisSnapshot; enabled: boolean }) {
  const decision = conversionState(snapshot.analysis);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const savedHeading = useRef<HTMLHeadingElement>(null);
  const attempt = useRef<{ key: string; body: string } | null>(null);
  const [intent, setIntent] = useState<ReportIntent>("save-report");
  const [receipt, setReceipt] = useState<ReportReceipt | null>(null);
  const [emailRequested, setEmailRequested] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const receiptId = receipt?.publicId;
  useEffect(() => {
    if (receiptId) savedHeading.current?.focus();
  }, [receiptId]);

  function openForm(event: MouseEvent<HTMLButtonElement>, action: ReportIntent) {
    trigger.current = event.currentTarget;
    if (action !== intent) {
      setIntent(action);
      setReceipt(null);
      setEmailRequested(false);
      attempt.current = null;
    }
    setError("");
    dialog.current?.showModal();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const fields = new FormData(event.currentTarget);
    const value = (name: string) => String(fields.get(name) ?? "").trim();
    const body = {
      reviewed: snapshot.reviewed, intent, share: fields.has("share"),
      ...(emailRequested || intent !== "save-report" ? { contact: {
        email: value("email"), company: value("company") || undefined, role: value("role") || undefined,
        spendBand: value("spend") || undefined, consent: fields.has("consent"),
      } } : {}),
    };
    const serialized = JSON.stringify(body);
    if (attempt.current?.body !== serialized) attempt.current = { key: crypto.randomUUID(), body: serialized };
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/reports", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...body, attempt: attempt.current.key }), signal: AbortSignal.timeout(29_000),
      });
      const payload: unknown = await response.json();
      if (!response.ok) {
        setError(payload && typeof payload === "object" && "message" in payload && typeof payload.message === "string"
          ? payload.message : "Report saving is temporarily unavailable.");
        return;
      }
      setReceipt(reportReceipt.parse(payload));
    } catch {
      setError("The report could not be confirmed. Retry with the same details to recover the same submission.");
    } finally { setBusy(false); }
  }

  async function retryEmail() {
    if (!attempt.current || !receipt || busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/reports/email", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ attempt: attempt.current.key }),
        signal: AbortSignal.timeout(29_000),
      });
      if (!response.ok) throw new Error("Email retry unavailable");
      const result: unknown = await response.json();
      if (!result || typeof result !== "object" || !("email" in result) || !("retryable" in result) || typeof result.retryable !== "boolean")
        throw new Error("Invalid delivery state");
      setReceipt({ ...receipt, email: deliveryState.parse(result.email), retryable: result.retryable });
    } catch {
      setError("Email status could not be confirmed. Your saved public link is unchanged.");
    } finally { setBusy(false); }
  }

  const followUp = decision.intent === "consultation" || decision.intent === "price-drop" ? decision.intent : null;
  const needsContact = intent !== "save-report" || emailRequested;
  return <>
    <div className="report-entry">
      {followUp === "consultation" && <p className="helper">Explore a consultation for this workload scale. Meterline is fictional. This records demonstration interest.</p>}
      <div className="actions">
        <button type="button" className="button" disabled={!enabled} onClick={(event) => openForm(event, "save-report")}>{titles["save-report"]}</button>
        {followUp && <button type="button" className="button secondary" disabled={!enabled} onClick={(event) => openForm(event, followUp)}>{titles[followUp]}</button>}
      </div>
      {!enabled && <p className="helper">Report storage is unavailable here. You can still review and edit your analysis.</p>}
    </div>
    <dialog className="panel report-dialog" ref={dialog} aria-labelledby="report-form-title" onClose={() => trigger.current?.focus()}
      onCancel={(event) => { if (busy) event.preventDefault(); }}>
      <div className="section-bar"><h2 id="report-form-title">{titles[intent]}</h2>
        <button type="button" className="text-action" disabled={busy} onClick={() => dialog.current?.close()}>Close</button></div>
      {receipt ? <div>
        <h3 tabIndex={-1} ref={savedHeading}>{intent === "save-report" ? "Public report created" : "Interest recorded"}</h3>
        {intent === "consultation" && <p>This records demonstration interest with fictional Meterline. No meeting has been booked.</p>}
        {intent === "price-drop" && <p>Price-drop interest was recorded. Automated alerts are unavailable.</p>}
        <p role="status">{emailCopy[receipt.email]}</p>
        <Link className="button" href={receipt.url} target="_blank" rel="noopener">Open public report</Link>
        <ShareButton url={receipt.url}/>
        {receipt.retryable && <button className="text-action" type="button" disabled={busy} onClick={retryEmail}>
          {busy ? "Checking delivery…" : "Retry report email"}
        </button>}
      </div> : <form key={intent} onSubmit={submit} aria-busy={busy}>
        <p>Anyone with the public link can view model names, workload volumes, estimated costs and savings. Contact details stay private.</p>
        <label className="report-check"><input type="checkbox" name="share" required/> I agree to create a public report.</label>
        {intent === "save-report" && <label className="report-check"><input type="checkbox" checked={emailRequested}
          onChange={(event) => setEmailRequested(event.target.checked)}/> Email me the report link</label>}
        {needsContact && <div className="field-grid report-fields">
          <label className="field">Email address<input name="email" type="email" autoComplete="email" maxLength={254} required/></label>
          <label className="field">Company (optional)<input name="company" autoComplete="organization" maxLength={100}/></label>
          <label className="field">Role (optional)<input name="role" autoComplete="organization-title" maxLength={100}/></label>
          <label className="field">Monthly LLM spend (optional)<select name="spend" defaultValue="">
            <option value="">Select a band</option><option value="under-50">Under $50</option>
            <option value="50-999">$50 to $999</option><option value="1000-4999">$1,000 to $4,999</option>
            <option value="5000-plus">$5,000 or more</option></select></label>
        </div>}
        {intent !== "save-report" && <label className="report-check"><input type="checkbox" name="consent" required/>
          {intent === "consultation" ? "Record my explicit interest in this fictional consultation workflow." : "Record my interest in future price-drop notifications."}</label>}
        <button className="button" type="submit" disabled={busy}>{busy ? "Saving…" : intent === "save-report" ? "Create public report" : "Record interest and create report"}</button>
      </form>}
      {error && <p role="alert" className="result-notice">{error}</p>}
    </dialog>
  </>;
}
