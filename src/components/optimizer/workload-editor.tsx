"use client";

import { useRef, useState } from "react";
import { Plus } from "lucide-react";
import { providers } from "@/lib/fixtures/example";

const prompts = [
  ["Chat assistant", "We run a support assistant with 40,000 chats per month, 1,200 input tokens and 350 output tokens per request."],
  ["Document summarization", "We summarize 12,000 documents monthly. Half can wait up to 24 hours."],
  ["Data extraction", "We extract fields from 200,000 tickets monthly using around 600 input tokens and 100 output tokens per request."],
];

const fields = [
  { key: "provider", label: "Provider", options: providers },
  { key: "model", label: "Model" },
  { key: "requests", label: "Monthly requests", numeric: true },
  { key: "input", label: "Average input tokens", numeric: true },
  { key: "output", label: "Average output tokens", numeric: true },
  { key: "task", label: "Task type", options: ["Chat", "Classification / extraction", "Summarization", "Code generation", "RAG / Q&A", "Agentic / multi-step"] },
  { key: "quality", label: "Quality requirement", options: ["Must stay frontier", "Good enough is fine", "Cheapest that works"] },
  { key: "prefix", label: "Repeated input prefix (%)", numeric: true, max: 100 },
  { key: "batch", label: "Requests that can wait 24 hours (%)", numeric: true, max: 100 },
] as const;

type FieldKey = (typeof fields)[number]["key"];
type Draft = { id: number; values: Partial<Record<FieldKey, string>> };

export function WorkloadEditor() {
  const [prompt, setPrompt] = useState("");
  const [selectedExample, setSelectedExample] = useState("");
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const nextId = useRef(1);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const addButton = useRef<HTMLButtonElement>(null);

  function addWorkload() {
    const id = nextId.current++;
    setDrafts((current) => [...current, { id, values: {} }]);
  }

  function updateWorkload(id: number, key: FieldKey, value: string) {
    setDrafts((current) => current.map((draft) => draft.id === id ? { ...draft, values: { ...draft.values, [key]: value } } : draft));
  }

  return (
    <>
      <div className="intake">
        <div className="intake-box">
          <label htmlFor="workload-description">Describe your AI workload</label>
          <textarea id="workload-description" ref={textarea} maxLength={4000} placeholder="Which model do you use, and what does it do?" value={prompt} onChange={(event) => setPrompt(event.target.value)} aria-describedby="intake-status"/>
          <p className="helper">Example prompts</p>
          <div className="prompt-actions">
            {prompts.map(([label, value]) => (
              <button className="chip" type="button" key={label} onClick={() => {
                setPrompt(value);
                setSelectedExample(label);
                textarea.current?.focus();
              }}>{label}</button>
            ))}
          </div>
          <p id="intake-status" className="helper">AI extraction is unavailable in this preview. You can try the manual fields below.</p>
          <p className="helper" role="status">{selectedExample && `Example draft: ${selectedExample}`}</p>
        </div>
        <div className="manual"><button className="text-action" type="button" onClick={() => {
          if (!drafts.length) addWorkload();
          addButton.current?.focus();
        }}>Configure manually</button></div>
      </div>
      <section className="workloads" aria-labelledby="workloads-heading">
        <div className="section-bar">
          <h2 id="workloads-heading">Your workload</h2>
          <button className="text-action" type="button" ref={addButton} onClick={addWorkload}><Plus size={18} aria-hidden="true"/> Add workload</button>
        </div>
        <p className="helper" role="status">{drafts.length ? `${drafts.length} manual ${drafts.length === 1 ? "workload" : "workloads"}` : "No workloads added yet."}</p>
        {drafts.map(({ id, values }) => (
          <details className="workload-card" key={id} open>
            <summary>Workload {id}<span>{[values.provider, values.model, values.requests && `${values.requests} requests/mo`].filter(Boolean).join(" · ") || "Manual draft"}</span></summary>
            <div className="field-grid">
              {fields.map((field) => (
                <label className="field" key={field.key}>{field.label}
                  {"options" in field ? (
                    <select value={values[field.key] ?? ""} onChange={(event) => updateWorkload(id, field.key, event.target.value)}>
                      <option value="">Select {field.label.toLowerCase()}</option>
                      {field.options.map((option) => <option key={option}>{option}</option>)}
                    </select>
                  ) : (
                    <input type={"numeric" in field ? "number" : "text"} min={"numeric" in field ? 0 : undefined} max={"max" in field ? field.max : undefined} value={values[field.key] ?? ""} onChange={(event) => updateWorkload(id, field.key, event.target.value)}/>
                  )}
                </label>
              ))}
            </div>
            <p className="helper">Manual values · draft validation will appear here when analysis is available.</p>
            <button className="text-action" type="button" onClick={() => {
              setDrafts((current) => current.filter((draft) => draft.id !== id));
              addButton.current?.focus();
            }} aria-label={`Remove workload ${id}`}>Remove workload</button>
          </details>
        ))}
      </section>
    </>
  );
}
