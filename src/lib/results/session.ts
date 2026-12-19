import { sessionLimit } from "../domain/analysis-snapshot";
import type { AnalysisSnapshot } from "../domain/analysis-snapshot";

export const snapshotKey = "tokenwise.analysis.v1";
const change = "tokenwise-analysis-change";
let temporary: string | undefined;

function notify() { window.dispatchEvent(new Event(change)); }

export function storeAnalysis(snapshot: AnalysisSnapshot) {
  const raw = JSON.stringify(snapshot);
  try {
    if (raw.length <= sessionLimit) {
      sessionStorage.setItem(snapshotKey, raw);
      temporary = undefined;
      notify();
      return;
    }
  } catch { /* Use current-tab memory when browser storage is unavailable. */ }
  temporary = raw;
  try { sessionStorage.removeItem(snapshotKey); } catch { /* Memory takes precedence. */ }
  notify();
}

export function readAnalysis(): string | null {
  if (temporary !== undefined) return temporary;
  try {
    const raw = sessionStorage.getItem(snapshotKey);
    return raw && raw.length > sessionLimit ? "" : raw;
  } catch { return null; }
}

export function analysisIsTemporary() { return temporary !== undefined; }

export function clearAnalysis() {
  temporary = undefined;
  try { sessionStorage.removeItem(snapshotKey); }
  catch { temporary = ""; }
  notify();
}

export function subscribeAnalysis(listener: () => void) {
  window.addEventListener(change, listener);
  window.addEventListener("pageshow", listener);
  return () => {
    window.removeEventListener(change, listener);
    window.removeEventListener("pageshow", listener);
  };
}
