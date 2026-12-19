"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { analysisResponseSchema, createSnapshot } from "@/lib/domain/analysis-snapshot";
import { storeAnalysis } from "@/lib/results/session";
import { Plus } from "lucide-react";
import type { ProviderId } from "@/lib/catalog/types";
import { createHandoffSchema } from "@/lib/domain/handoff";
import { descriptionLimit, extractionDrafts, extractionSchema, storedDraftSchema, toDraftValues } from "@/lib/domain/intake";
import type { WorkloadDraft, WorkloadKey } from "@/lib/domain/intake";
import { workloadLimits } from "@/lib/domain/workload";
import type { createWorkloadsSchema } from "@/lib/domain/workload";
import type { AnalysisInput } from "@/lib/domain/analysis-input";
import { AdvancedOptions, readAdvanced } from "./advanced-options";

const storageKey = "tokenwise.workloads.v1";
const prompts = [
  ["Chat assistant", "We run a support assistant with 40,000 chats per month, 1,200 input tokens and 350 output tokens per request."],
  ["Document summarization", "We summarize 12,000 documents monthly. Half can wait up to 24 hours."],
  ["Data extraction", "We extract fields from 200,000 tickets monthly using around 600 input tokens and 100 output tokens per request."],
];
const fields = [
  { key: "monthlyRequests", label: "Monthly requests" },
  { key: "averageInputTokens", label: "Average input tokens" },
  { key: "averageOutputTokens", label: "Average output tokens" },
  { key: "task", label: "Task type", options: [["chat", "Chat"], ["extraction", "Classification / extraction"],
    ["summarization", "Summarization"], ["code", "Code generation"], ["rag", "RAG / Q&A"], ["agentic", "Agentic / multi-step"]] },
  { key: "quality", label: "Quality requirement", options: [["must-stay-frontier", "Must stay frontier"],
    ["good-enough", "Good enough is fine"], ["cheapest-that-works", "Cheapest that works"]] },
  { key: "repeatedPrefixPercent", label: "Repeated input prefix (%)", max: 100 },
  { key: "batchEligiblePercent", label: "Requests that can wait 24 hours (%)", max: 100 },
] as const;

type ModelInput = NonNullable<ReturnType<Parameters<typeof createWorkloadsSchema>[0]>>;
type ProviderOption = { id: ProviderId; name: string; models: (ModelInput & { id: string; name: string })[] };

export function WorkloadEditor({ providers, catalogVersion }: { providers: ProviderOption[]; catalogVersion: string }) {
  const router = useRouter();
  const [prompt, setPrompt] = useState("");
  const [drafts, setDrafts] = useState<WorkloadDraft[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [intakeStatus, setIntakeStatus] = useState("");
  const [submission, setSubmission] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [explanations, setExplanations] = useState<Record<string, string>>({});
  const nextId = useRef(1);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const addButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const restore = setTimeout(() => {
      try {
        const parsed = storedDraftSchema.safeParse(JSON.parse(localStorage.getItem(storageKey) ?? "null"));
        if (parsed.success) {
          const restored = parsed.data.drafts.map((draft) => {
            const provider = providers.find(({ id }) => id === draft.values.providerId);
            const model = provider?.models.find(({ id }) => id === draft.values.modelId);
            return { ...draft, values: { ...draft.values, providerId: provider?.id ?? "", modelId: model?.id ?? "" } };
          });
          setDrafts(restored);
          nextId.current = Math.max(0, ...restored.map(({ id }) => Number(id)).filter(Number.isSafeInteger)) + 1;
        }
      } catch { /* Unavailable or corrupted storage starts a fresh session. */ }
      setLoaded(true);
    }, 0);
    return () => clearTimeout(restore);
  }, [providers]);

  useEffect(() => {
    if (!loaded) return;
    try {
      if (drafts.length) localStorage.setItem(storageKey, JSON.stringify({ version: 1, drafts }));
      else localStorage.removeItem(storageKey);
    } catch { /* The in-memory workflow still works. */ }
  }, [drafts, loaded]);

  function addWorkload() {
    const draft = { id: String(nextId.current++), values: {}, provenance: {}, extracted: false, reviewed: false };
    setDrafts((current) => current.length >= workloadLimits.lines ? current : [...current, draft]);
    setSubmission("");
  }

  function updateWorkload(id: string, key: WorkloadKey, value: string) {
    setSubmission("");
    setErrors((current) => ({ ...current, [id + key]: "", ...(key === "providerId" ? { [id + "modelId"]: "" } : {}) }));
    setDrafts((current) => current.map((draft) => {
      if (draft.id !== id) return draft;
      const values = { ...draft.values, [key]: value };
      if (key === "providerId" && draft.values.providerId !== value) values.modelId = "";
      return { ...draft, values, reviewed: false, provenance: { ...draft.provenance, [key]: "edited" } };
    }));
  }

  async function extract() {
    if (!prompt.trim() || extracting) return;
    setExtracting(true);
    setIntakeStatus("Extracting workload details...");
    try {
      const response = await fetch("/api/intake", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ description: prompt }),
        signal: AbortSignal.timeout(29_000),
      });
      const body = await response.json();
      if (!response.ok) {
        setIntakeStatus(typeof body.message === "string" ? body.message : "Extraction failed. Continue manually.");
        return;
      }
      const result = extractionSchema.parse(body);
      const additions = extractionDrafts(result, () => String(nextId.current++)).slice(0, workloadLimits.lines - drafts.length);
      const notes: Record<string, string> = {};
      for (const [index, draft] of additions.entries()) {
        const line = result.workloads[index];
        for (const { field, reason } of line.inferences) notes[draft.id + field] = reason;
        if (line.unresolvedModel) notes[draft.id + "modelId"] = "Unresolved model: " + line.unresolvedModel;
      }
      setExplanations((current) => ({ ...current, ...notes }));
      setDrafts((current) => [...current, ...additions].slice(0, workloadLimits.lines));
      setSubmission("");
      setIntakeStatus(additions.length < result.workloads.length
        ? "Some drafts could not be appended. The workload limit is 20."
        : "Extracted drafts were appended. Review all fields before submitting. " + result.warnings.join(" "));
    } catch {
      setIntakeStatus("Extraction could not finish. Your drafts are available for manual entry.");
    } finally { setExtracting(false); }
  }

  const handoff = createHandoffSchema(catalogVersion, (id) => providers.flatMap(({ models }) => models).find((model) => model.id === id));
  const base = { version: 1 as const, catalogVersion, workloads: drafts.map(toDraftValues), optionsByWorkloadId: {} };
  const validated = handoff.safeParse(base);
  const needsReview = drafts.some(({ extracted, reviewed }) => extracted && !reviewed);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmission("");
    if (!validated.success) {
      const issues: Record<string, string> = {};
      for (const issue of validated.error.issues) {
        const [, index, key] = issue.path;
        const draft = typeof index === "number" ? drafts[index] : undefined;
        if (draft && key) issues[draft.id + String(key)] = issue.code === "custom" ? issue.message : `Enter a valid ${fields.find((field) => field.key === key)?.label.toLowerCase() ?? String(key)}.`;
      }
      setErrors(issues);
      setSubmission(Object.keys(issues).length ? "Correct the marked workload fields." : validated.error.issues[0].message);
      return;
    }
    if (needsReview) {
      setSubmission("Confirm that you reviewed each extracted workload.");
      return;
    }
    const form = new FormData(event.currentTarget);
    const candidates = providers.flatMap(({ models }) => models);
    const options: Record<string, AnalysisInput> = {};
    for (const line of validated.data.workloads) {
      const result = readAdvanced(form, line, candidates);
      if (!result.success) {
        setSubmission("Review the advanced assumptions for workload " + line.id + ".");
        return;
      }
      if (Object.keys(result.data).length) options[line.id] = result.data;
    }
    setErrors({});
    setSubmitting(true);
    const reviewed = { ...validated.data, optionsByWorkloadId: options };
    try {
      const response = await fetch("/api/workloads", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(reviewed),
        signal: AbortSignal.timeout(10_000),
      });
      const body: unknown = await response.json();
      const result = analysisResponseSchema.safeParse(body);
      if (!response.ok) {
        const message = body && typeof body === "object" && "message" in body && typeof body.message === "string"
          ? body.message : undefined;
        setSubmission(message ?? (result.success ? result.data.analysis.problems[0]?.message : undefined)
          ?? "The server rejected these workloads. Review your inputs and try again.");
        return;
      }
      if (!result.success) {
        setSubmission("The analysis response could not be verified. Try again.");
        return;
      }
      const snapshot = createSnapshot(reviewed, result.data.analysis, new Date().toISOString());
      if (!snapshot.success) {
        setSubmission("The result does not match this configuration. Try again.");
        return;
      }
      storeAnalysis(snapshot.data);
      router.push("/results");
    } catch {
      setSubmission("The analysis could not finish. Your drafts are available to retry.");
    } finally { setSubmitting(false); }
  }

  function feedback(draft: WorkloadDraft, key: WorkloadKey) {
    const error = errors[draft.id + key];
    const provenance = draft.provenance[key];
    const note = explanations[draft.id + key];
    return error || (draft.extracted && (!draft.values[key] ? note || "Missing. Enter a value."
      : provenance === "inferred" ? `Inferred: ${note ?? "Review this estimate."}`
      : provenance === "edited" ? "Manually edited." : "Extracted from your description."));
  }

  return <>
    <div className="intake">
      <div className="intake-box">
        <label htmlFor="workload-description">Describe your AI workload</label>
        <textarea id="workload-description" ref={textarea} maxLength={descriptionLimit} placeholder="Which model do you use, and what does it do?"
          value={prompt} onChange={(event) => setPrompt(event.target.value)} aria-describedby="intake-status"/>
        <p className="helper">Example prompts</p>
        <div className="prompt-actions">{prompts.map(([label, value]) =>
          <button className="chip" type="button" key={label} onClick={() => { setPrompt(value); textarea.current?.focus(); }}>{label}</button>)}</div>
        <button className="text-action" type="button" disabled={!loaded || extracting || !prompt.trim() || drafts.length >= workloadLimits.lines}
          onClick={extract}>{extracting ? "Extracting..." : "Extract workloads"}</button>
        <p id="intake-status" className="helper" role="status">{intakeStatus || "Extraction appends drafts for your review. You can enter workloads manually at any time."}</p>
      </div>
      <div className="manual"><button className="text-action" type="button" disabled={!loaded} onClick={() => {
        if (!drafts.length) addWorkload();
        addButton.current?.focus();
      }}>Configure manually</button></div>
    </div>
    <form className="workloads" aria-labelledby="workloads-heading" noValidate onSubmit={submit}>
      <div className="section-bar">
        <h2 id="workloads-heading">Your workload</h2>
        <button className="text-action" type="button" ref={addButton} disabled={!loaded || drafts.length >= workloadLimits.lines} onClick={addWorkload}>
          <Plus size={18} aria-hidden="true"/> Add workload
        </button>
      </div>
      <p className="helper" role="status">{!loaded ? "Restoring drafts..." : drafts.length
        ? `${drafts.length} ${drafts.some(({ extracted }) => extracted) ? "" : "manual "}${drafts.length === 1 ? "workload" : "workloads"}` : "No workloads added yet."}</p>
      {drafts.map((draft) => {
        const { id, values } = draft;
        const provider = providers.find(({ id }) => id === values.providerId);
        const model = provider?.models.find(({ id }) => id === values.modelId);
        const a11y = (key: WorkloadKey) => ({
          id: `${id}-${key}`, "aria-describedby": `${id}-${key}-hint`, "aria-invalid": Boolean(errors[id + key]) || undefined,
        });
        const hint = (key: WorkloadKey, fallback?: string) => <span id={`${id}-${key}-hint`} className="helper">{feedback(draft, key) || fallback}</span>;
        return <details className="workload-card" key={id} open>
          <summary>Workload {id}<span>{[provider?.name, model?.name, values.monthlyRequests && `${values.monthlyRequests} requests/mo`]
            .filter(Boolean).join(" · ") || (draft.extracted ? "Extracted draft" : "Manual draft")}</span></summary>
          <div className="field-grid">
            <div className="field"><label htmlFor={`${id}-providerId`}>Provider</label>
              <select {...a11y("providerId")} value={provider?.id ?? ""} onChange={(event) => updateWorkload(id, "providerId", event.target.value)}>
                <option value="">Select provider</option>
                {providers.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
              </select>{hint("providerId")}
            </div>
            <div className="field"><label htmlFor={`${id}-modelId`}>Model</label>
              <select {...a11y("modelId")} value={model?.id ?? ""} disabled={!provider} onChange={(event) => updateWorkload(id, "modelId", event.target.value)}>
                <option value="">Select model</option>
                {provider?.models.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
              </select>{hint("modelId", !provider ? "Select a provider to see models." : !model ? "Choose a model for this provider." : "")}
            </div>
            {fields.map((field) => <div className="field" key={field.key}>
              <label htmlFor={`${id}-${field.key}`}>{field.label}</label>
              {"options" in field ? <select {...a11y(field.key)} value={values[field.key] ?? ""}
                onChange={(event) => updateWorkload(id, field.key, event.target.value)}>
                <option value="">Select {field.label.toLowerCase()}</option>
                {field.options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
              </select> : <input {...a11y(field.key)} type="number" min={0} max={"max" in field ? field.max : undefined}
                step={"max" in field ? "any" : 1} value={values[field.key] ?? ""}
                onChange={(event) => updateWorkload(id, field.key, event.target.value)}/>}
              {hint(field.key)}
            </div>)}
          </div>
          {draft.extracted && <label><input type="checkbox" checked={draft.reviewed} onChange={(event) => {
            const reviewed = event.target.checked;
            setDrafts((current) => current.map((line) => line.id === id ? { ...line, reviewed } : line));
          }}/> I reviewed this extracted workload</label>}
          <AdvancedOptions key={model?.id ?? "none"} id={id} currentModelId={model?.id ?? ""} providers={providers}/>
          <button className="text-action" aria-label={`Remove workload ${id}`} type="button" onClick={() => {
            setDrafts((current) => current.filter((line) => line.id !== id));
            setSubmission("");
            addButton.current?.focus();
          }}>Remove workload</button>
        </details>;
      })}
      {drafts.length > 0 && <div className="prompt-actions">
        <button className="text-action" disabled={submitting} type="submit">{submitting ? "Analyzing workload…" : "Analyze workload"}</button>
        <button className="text-action" type="button" disabled={extracting || submitting} onClick={() => {
          setDrafts([]); setErrors({}); setExplanations({}); setSubmission(""); setIntakeStatus("");
          addButton.current?.focus();
        }}>Clear workload drafts</button>
      </div>}
      {drafts.length > 0 && <p className="helper">{validated.success && !needsReview ? "Ready to analyze." : "Complete the required fields and review extracted drafts."}</p>}
      <p className="helper" role="status">{submission}</p>
    </form>
  </>;
}
