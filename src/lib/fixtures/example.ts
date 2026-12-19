export const providers = ["OpenAI", "Anthropic", "Google Gemini", "Mistral", "DeepSeek", "Hosted open-weight models"] as const;

export const example = {
  id: "example",
  current: 2400,
  changes: [
    { label: "Model replacement", amount: 720, workload: "Support assistant", rationale: "Evaluate a smaller model on representative support requests." },
    { label: "Prompt caching", amount: 480, workload: "Document Q&A", rationale: "Check whether repeated document context qualifies for cache pricing." },
    { label: "Batch processing", amount: 240, workload: "Ticket classification", rationale: "Check whether nightly jobs can use asynchronous processing." },
    { label: "Routing", amount: 0, workload: null },
    { label: "Committed capacity", amount: 0, workload: null },
  ],
  requests: 1200000,
  inputTokens: 1540,
  outputTokens: 520,
};

export const monthlySavings = example.changes.reduce((total, change) => total + change.amount, 0);
export const optimized = example.current - monthlySavings;
export const annualSavings = monthlySavings * 12;
export const reduction = monthlySavings / example.current * 100;
export const dollars = (value: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(value);
