# TokenWise assessment handoff

**Hold submission.** Deadline December 24, 2026 at 11:59 PM IST. TokenWise helps engineering leads compare their LLM workload against published prices, review optional AI extraction, and share a frozen cost estimate. The fictional Meterline scenario is separate from provider savings.

[Public repository](https://github.com/Abhiix0/token-wise) · [Production](https://token-wise-three.vercel.app/) · [Hosted verification](PRODUCTION_VERIFICATION.md) · [Demo recording instructions](RELEASE.md#owner-recordable-demo-and-submission)

## Customer discovery

All four survey respondents were student developers on personal projects. All four reported difficulty selecting cheaper models without losing quality. Three reported difficulty understanding token usage, two reported unexpected bills, and two reported nonzero monthly API spending. All three who tried TokenWise rated it positively. Commercial startup demand and willingness to pay remain unvalidated. Owner review and the three qualifying interviews are still required before submission. [Survey method, counts and limits](CUSTOMER_RESEARCH.md)

## Acceptance matrix

All fourteen owner-requested Markdown files are at the repository root. The [development log](../DEVLOG.md) traces engineering milestones to Git, and the [daily build log](../BUILD_LOG.md) follows the brief’s six-entry format. The [README document index](../README.md#assessment-documents) links the complete set.

Reviewed against the eight-page Credex brief on December 23 (repository snapshot at December 22 commit 855d05a). Status reflects the evidence identified below.

Requirement | Evidence | Status | Required action
--- | --- | --- | ---
Multi-line manual workload entry and persistence | Browser suite covers provider/model, volume, task, quality, prefix, batch eligibility, reload and multiple workloads | PASS | None.
Six families with three distinct priced tiers each | Catalog 2026-12-20.1 has 18 models, six families, 44 sources and 29 task classifications | PARTIAL | Four families meet the tier requirement. Revisit when qualifying rates and distinct models exist.
Reviewed plain-English intake | Production prompt and schema, manual fallback tests, historical hosted settlement | PASS | Reconcile provider billing separately if available.
Deterministic cost engine | Unit suite and fixtures for switching, caching, batch and mixed routing | PASS | Preserve snapshots and regression fixtures.
Results and conversion | Hosted manual results and conditional recommendations, high/low savings paths in browser tests | PASS | Retain opt-in flows.
Private lead capture, PostgreSQL, transactional report email | Prior hosted save and one accepted onboarding message received by owner | PARTIAL | Verify an owned sending domain and explicitly authorized independent recipient.
Shareable report and dynamic social metadata | Approved historical report and image, unknown ID 404 | PASS | Disclose that possession of the public URL permits access.
Framework, server-side AI, abuse controls and spend limit | Next.js, TypeScript, server handlers, limits and serialized UTC reservations at $4/day | PASS | Monitor settlement and key use outside the app.
Mobile performance/accessibility/best practices | December 23 canonical mobile CLI: Performance 75, 89, 89. Accessibility and Best Practices 100 on all runs. CLS 0 throughout. | Median meets 85/90/90; two of three individual passes | December 22 Google-hosted PSI attempts returned no report.
README.md | Product, production link, setup, three embedded screenshots and five trade-offs | PARTIAL | Owner will provide the video URL directly in the form. The brief also requires it in the README.
ARCHITECTURE.md | System diagram, data flow, stack, latency, cost and scaling | PASS | None.
TESTS.md and .github/workflows/ci.yml | Unit, browser and disposable DB inventories and main-push workflow | PASS | Confirm exact-SHA workflow success before handoff.
PRICING_SOURCES.md and MODEL_TIERS.md | Generated catalog documents, official sources and classification caveats | PASS | Keep partial lineup coverage explicit.
PROMPTS.md | Shipped messages, schema and rationale. Failed implementation tests documented | PARTIAL | Supply an actual failed early extraction example for the prompt evolution claim.
GTM.md, UNIT_ECONOMICS.md and METRICS.md | 455, 383 and 333 whitespace-delimited words including headings. Acquisition and retention are assumptions | PASS | Replace assumptions only with measured evidence.
LANDING_COPY.md | Hero, CTA, FAQ and proposed social proof copy sourced to a four-person student survey | PASS | Review proposed wording before publication.
CUSTOMER_CONVERSATIONS.md | Four survey responses and an interview guide; zero of three qualifying conversations documented | BLOCKED | Three 10–15 minute conversations, 150–300 words each, participant context, three direct quotes, surprise and implication.
RETRO.md | All five answers are within 150–400 words. Proposed scores in rubric order: 8, 8, 9, 9, 8. | PARTIAL | Owner approval outstanding. A hosted extraction error is documented, but an early-version input and fix are unverified.
BUILD_LOG.md and Git history | December 18–23 hours were 5, 5, 2, 1, 2 and 2, totaling 17 hours. December 18 planning predates the first commit. | See release identity | Five distinct author dates required.
Final form and recording | Final narrated demo MP4 rendered; accessible URL and owner submission outstanding | BLOCKED | Host the video, verify signed-out playback, and submit once after review.

## Financial checks

The fixed monthly path is $6,000 → $3,000 → $2,334.40 → $1,867.52. Annual provider savings are ($6,000 − $1,867.52) × 12 = $49,589.76. Mixed routing gives $8 → $6.50. The fictional example gives $1,000 → $600 → $480. GPT-6.2 Sol accepts up to 922,000 input tokens. Historical reports retain their catalog snapshot.

The hypothetical business cohort spends $1,440 for two customers, or $720 each. At $12,000 ARR and 70% gross margin, first-year gross profit per customer is $8,400. The cohort needs 0.17143 expected customers to cover acquisition expense. At six additions monthly and 98% monthly retention, 6 × (1 − 0.98^18) / 0.02 gives 91.46 active customers, about $1.10M ARR. These are projections.

DeepSeek lists two distinct direct models. Its legacy Flash IDs resolve to one revision. Groq publicly prices the 120B and 20B production text models, while the enterprise Llama entries require quotes. Neither supports adding a third priced tier. [DeepSeek](https://api-docs.deepseek.com/quick_start/pricing/) · [Groq](https://console.groq.com/docs/models)

## Release identity

P08 release SHA **`623f58427764b8969e091d3b229d2d201a396737`**. Local HEAD and remote main matched after the normal push. Git records five distinct author dates, December 19, 20, 21, 22 and 23. This handoff records the release SHA in a subsequent documentation commit. [Release tree](https://github.com/Abhiix0/token-wise/tree/623f58427764b8969e091d3b229d2d201a396737) · [Exact release CI](https://github.com/Abhiix0/token-wise/actions/runs/51246840718) · [Exact release deployment](https://vercel.com/abhis-projects-5024a34b/token-wise/AWMhT6mmt2GG2sszSWxaQQ3nBwGu) · [Current main revision and checks](https://github.com/Abhiix0/token-wise/commit/main)

December 23 local checks passed 135 unit tests, 36 ordinary browser tests, three database-backed browser scenarios and both disposable database suites. Production dependencies had zero reported advisories. Canonical mobile navigation, manual analysis, both example views, the historical report, its 1200 × 630 image and the unknown-ID 404 passed. [Detailed measurements and scope](PRODUCTION_VERIFICATION.md)

Local and remote main matched the December 22 baseline `855d05a22aecac95d88b01e3946f5488311c401d` before release. See the [main workflow history](https://github.com/Abhiix0/token-wise/actions/workflows/ci.yml) and [dated production verification](PRODUCTION_VERIFICATION.md). The owner will review and submit the official form.

The earlier December 22 release has its own [revision](https://github.com/Abhiix0/token-wise/tree/7a33e73b0958ab6a27977ae8e6e0359dacd80966), [CI run](https://github.com/Abhiix0/token-wise/actions/runs/51083813129) and [Vercel deployment](https://vercel.com/abhis-projects-5024a34b/token-wise/CFm7AWXMJKxgYbNtHfLGVdRBKXwz). The owner approved retention periods that day for future implementation.
