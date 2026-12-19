"use client";

import { useState } from "react";
import { Share2 } from "lucide-react";

export function ShareButton() {
  const [status, setStatus] = useState("");

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setStatus("Example report link copied.");
    } catch {
      setStatus("Copy the example report URL from your address bar.");
    }
  }

  return <div><button type="button" className="button secondary" onClick={copyLink}><Share2 size={17} aria-hidden="true"/> Share example</button><p className="helper" role="status">{status}</p></div>;
}
