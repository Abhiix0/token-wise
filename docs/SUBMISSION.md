# TokenWise assessment handoff

**Hold submission.** Deadline December 24, 2026 at 11:59 PM IST. TokenWise helps engineering leads compare their LLM workload against published prices, review optional AI extraction, and share a frozen cost estimate. The fictional Meterline scenario is separate from provider savings.

[Public repository](https://github.com/Abhiix0/token-wise) · [Production](https://token-wise-three.vercel.app/) · [Hosted verification](PRODUCTION_VERIFICATION.md) · [Demo recording instructions](RELEASE.md#owner-recordable-demo-and-submission)

## Customer discovery

All four survey respondents were student developers on personal projects. All four reported difficulty selecting cheaper models without losing quality. All three who tried TokenWise rated it positively. Commercial startup demand and willingness to pay remain unvalidated. Owner review and the three qualifying interviews are still required before submission. [Survey method, counts and limits](CUSTOMER_RESEARCH.md)

## Acceptance matrix

Reviewed against the eight-page Credex brief on December 22. Status reflects the evidence identified below.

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
Mobile performance/accessibility/best practices | December 22 canonical mobile CLI scores 92/100/100, 98/100/100 and 100/100/100. Zero CLS throughout | PASS | Google-hosted PSI remains NOT VERIFIED after quota and resolution errors.
README.md | Product, links, setup, screenshots and decisions present | PARTIAL | Add a real accessible demo.
ARCHITECTURE.md | System diagram, data flow, stack, latency, cost and scaling | PASS | None.
TESTS.md and .github/workflows/ci.yml | Unit, browser and disposable DB inventories and main-push workflow | PASS | Confirm exact-SHA workflow success before handoff.
PRICING_SOURCES.md and MODEL_TIERS.md | Generated catalog documents, official sources and classification caveats | PASS | Keep partial lineup coverage explicit.
PROMPTS.md | Shipped messages, schema and rationale. Failed implementation tests documented | PARTIAL | Supply an actual failed early extraction example for the prompt evolution claim.
GTM.md, UNIT_ECONOMICS.md and METRICS.md | 455, 383 and 333 whitespace-delimited words including headings. Acquisition and retention are assumptions | PASS | Replace assumptions only with measured evidence.
LANDING_COPY.md | Hero, CTA, FAQ and proposed social proof copy sourced to a four-person student survey | PASS | Review proposed wording before publication.
CUSTOMER_CONVERSATIONS.md | Four survey responses and an interview guide; zero of three qualifying conversations documented | BLOCKED | Three 10–15 minute conversations, 150–300 words each, participant context, three direct quotes, surprise and implication.
RETRO.md | Five owner-based answers, proposed ratings and documented hotfix | PARTIAL | Owner to approve final wording and ratings. Hosted extraction failure is documented without an early-version claim.
BUILD_LOG.md and Git history | December 19–21 before this release preparation, December 22 work documented | PARTIAL | Owner confirmed 5, 5, 2, 1 and 2 hours for Days 1–5. Complete December 23 after meaningful work. Five genuine dates required.
Final form and recording | Demo and owner submission outstanding | BLOCKED | Check video in signed-out browser and submit once after review.

## Financial checks

The fixed monthly path is $6,000 → $3,000 → $2,334.40 → $1,867.52. Annual provider savings are ($6,000 − $1,867.52) × 12 = $49,589.76. Mixed routing gives $8 → $6.50. The fictional example gives $1,000 → $600 → $480. GPT-6.2 Sol accepts up to 922,000 input tokens. Historical reports retain their catalog snapshot.

The hypothetical business cohort spends $1,440 for two customers, or $720 each. At $12,000 ARR and 70% gross margin, first-year gross profit per customer is $8,400. The cohort needs 0.17143 expected customers to cover acquisition expense. At six additions monthly and 98% monthly retention, 6 × (1 − 0.98^18) / 0.02 gives 91.46 active customers, about $1.10M ARR. These are projections.

DeepSeek lists two distinct direct models. Its legacy Flash IDs resolve to one revision. Groq publicly prices the 120B and 20B production text models, while the enterprise Llama entries require quotes. Neither supports adding a third priced tier. [DeepSeek](https://api-docs.deepseek.com/quick_start/pricing/) · [Groq](https://console.groq.com/docs/models)

## Release identity

Verified release commit **7a33e73b0958ab6a27977ae8e6e0359dacd80966**. The subsequent documentation commit records its evidence. [Release tree](https://github.com/Abhiix0/token-wise/tree/7a33e73b0958ab6a27977ae8e6e0359dacd80966) · [Successful release CI](https://github.com/Abhiix0/token-wise/actions/runs/51083813129) · [Successful Vercel deployment](https://vercel.com/abhis-projects-5024a34b/token-wise/CFm7AWXMJKxgYbNtHfLGVdRBKXwz)

The core manual application is operational. Broad email delivery remains restricted. Retention periods were approved for future implementation on December 22. Official form submission remains with the owner.

Application baseline checked locally and on remote main before this documentation release: 1873030f98d73ae802b29fb478304d50d3100d95. Exact commit checks and deployment statuses are attached by GitHub to each revision. [Main workflow history](https://github.com/Abhiix0/token-wise/actions/workflows/ci.yml)

Local release verification passed 135 unit tests, 36 ordinary Chromium tests, three database-backed Chromium tests, and both disposable database suites. Production dependency audit reported zero vulnerabilities. See the dated [verification log](PRODUCTION_VERIFICATION.md) for failed attempts and scope.
