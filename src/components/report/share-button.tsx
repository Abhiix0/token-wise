"use client";

import { useState } from "react";
import { Share2 } from "lucide-react";

export function ShareButton({ url }: { url?: string }) {
  const [status, setStatus] = useState("");

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url ?? window.location.href);
      setStatus(url ? "Report link copied." : "Example report link copied.");
    } catch {
      setStatus("Copy the report URL from your address bar or link field.");
    }
  }

  async function nativeShare() {
    if (!url) return;
    if (!navigator.share) { await copyLink(); return; }
    try { await navigator.share({ title: "TokenWise cost report", url }); }
    catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      await copyLink();
    }
  }

  return <div><button type="button" className="button secondary" onClick={copyLink}><Share2 size={17} aria-hidden="true"/> {url ? "Copy report link" : "Share example"}</button>
    {url && <button type="button" className="text-action" onClick={nativeShare}>Share report</button>}
    {url && <label className="field">Public link<input readOnly value={url} onFocus={(event) => event.currentTarget.select()}/></label>}
    <p className="helper" role="status">{status}</p></div>;
}
