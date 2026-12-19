# TokenWise — Product Requirements Document

**Version:** 1.0 | **Date:** 2026-12-18 | **Status:** Implementation baseline

**Assessment:** Credex Web Development Intern Assignment, Round 1, fictional company Meterline, LLM Cost Optimizer. **Deadline:** December 24, 2026, 11:59 PM IST. Development log dates: December 18–23; December 24 is submission buffer.

## 1. Product definition

TokenWise is a free, no-login web application that estimates LLM API expenditure and identifies defensible opportunities to reduce it through model selection, prompt caching, batch processing, routing and committed capacity. It is also a lead-generation asset for Meterline. The product must deliver value before requesting an email.

**Positioning:** Financial clarity for teams building with LLM APIs.

**Proposed hero:** “Spend less on your LLM workloads.”

**Subheadline:** “Describe your workload, compare model costs, and discover practical savings backed by transparent pricing and assumptions.”

**Primary CTA:** Analyze my workload.

Primary persona hypothesis: a technical founder or engineering lead at an early-stage AI SaaS company who owns API expenditure and has recently noticed a rising bill. Validate this hypothesis through real conversations; it is not established research.

### Goals and non-goals

- Complete all six assessment MVP features, with a useful report even when AI intake is unavailable.
- Make cost estimates reproducible, explainable and traceable to current official prices.
- Deliver a polished, accessible, mobile-friendly experience with minimal friction.
- Convert interested users into qualified leads without gating results.
- Exclude accounts, subscriptions, actual request routing infrastructure, live benchmarking, CSV import, automated price alerts and embeddable widgets from MVP. The low-savings alert signup records interest only; do not promise an implemented alert service.

## 2. Approved design direction: Ledger Glacier

Product name is **TokenWise** throughout; Ledger Glacier is the theme, not the product name. The four approved reference mockups establish composition and visual language, not verified prices, model choices, exact copy or mathematical results. Replace inconsistent logos and example percentages with a single TokenWise identity and computed data.

| Token | Value | Usage |
|---|---|---|
| Canvas | `#F5F4EF` | Warm ivory background |
| Ink | `#171717` | Primary text |
| Forest | `#174D35` | Primary CTA and positive savings |
| Sage | `#DCE6D5` | Positive status surfaces |
| Glacier | `#A8CDE0` | Decorative ripples and baseline chart |
| Ice | `#E4EFF5` | Secondary surfaces |
| Slate blue | `#426B85` | Secondary interactive accents |
| Border (proposed) | `#D5D4CE` | Dividers and fine outlines |

Typography: Instrument Serif for editorial headings and hero numbers; Geist for interface and body; IBM Plex Mono for technical labels and tabular data. Self-host or use optimized font delivery with fallback fonts. Use approximately 75% neutral, 15% green, 10% blue as a visual guideline. Green signals savings; blue signals intelligence and baseline data. Do not rely on color alone.

Visual signature: soft glacier-blue flowing contour/ripple bands, fading into ivory; use lightweight decorative SVG/CSS, not a full-page raster screenshot. Keep text and controls real HTML. Ripples must not impair contrast or interaction. No heavy parallax, neon, generic gradient blobs, excessive card grids or dashboard sidebar. Use thin borders, restrained radius (8–12px proposed), generous whitespace, asymmetric editorial layouts, and subtle motion with reduced-motion support.

Proposed layout: max content width 1440px, desktop gutters 48–64px, mobile gutters 16–24px, 8px spacing rhythm. Responsive headings and numbers must wrap without clipping. At narrow widths stack columns, convert tables into readable cards or labeled scroll regions, and maintain keyboard navigation and visible focus. Test at 360, 768 and 1440px. Aim for WCAG AA contrast; verify actual rendered combinations.

## 3. Information architecture and screen specifications

Exactly four primary screens; supporting dialogs, disclosures and landing anchors are not separate primary screens. Proposed routes: `/`, `/optimize`, `/results/[id]`, `/r/[id]`. Results and public report use the same immutable calculation snapshot; public data is explicitly allowlisted. Results route is not an authentication boundary and must never expose lead data.

### S01 — Landing

Reference: editorial left-aligned serif headline, right-side floating cost cards over blue ripples, provider strip beneath. Minimal header with TokenWise wordmark, How it works, Models, Pricing, FAQ and primary CTA. Navigation links resolve to actual sections/disclosures, not dead links.

Above fold: free-tool label, hero, short subheadline, primary CTA and optional demo link only once a real demo exists. Example cost cards must be labeled illustrative, with internally consistent figures. Do not advertise an unsupported universal savings percentage. Below fold: supported provider strip, concise three-step explanation, pricing/methodology transparency, five FAQ questions including “Is my data stored?” and “How accurate is this?”, footer. Social proof may be mocked only if explicitly labeled; prefer no deceptive endorsements. CTA opens optimizer without login.

### S02 — Optimizer

Reference: centered “What are you building?” heading, spacious natural-language input, example chips, manual alternative and compact expandable workload cards. Empty state shows no fabricated detected workloads. Example chips populate editable example text, clearly identified as examples.

States: empty, editing, extracting, extraction success, partial/invalid extraction, timeout/rate limit/budget exhaustion, manual mode, review, submitting. First action is **Extract workload**; final action is **Calculate savings** after review. Do not calculate automatically from unreviewed AI guesses.

Each workload card displays task, provider/model, requests/month and average tokens. Expanded fields include every required input below, inferred-value badges, validation messages, edit/remove actions. Add multiple workloads. Advanced fields are discoverable and never silently omitted. Manual path uses the same schema and works without AI. Persist draft form across reloads in local storage with versioning, reset action and graceful recovery from invalid stored data; do not persist raw prompt text unnecessarily or store emails locally.

### S03 — Results

Reference: dominant annual savings figure on left, current → optimized monthly spend, estimated reduction, save/share actions; waterfall chart and expandable recommendation cards on right. Stack on mobile. Show monthly savings as well. All figures are derived from engine output, not independent UI calculations.

Each workload expands to current model/cost, recommended change/cost, savings, one-sentence deterministic rationale, top three eligible model options with price, task-specific quality tier and trade-off. If fewer than three defensible options exist, show available options and explain why. Include lever contributions for downgrade, caching, batch and routing, including zero/not applicable; committed discount is separately identified. Provide source links, dates, assumptions, calculation order and limitations in accessible disclosures. Chart has textual equivalent.

Savings above $1,000/month: prominent Meterline consultation CTA; use a configured genuine booking destination or clearly labeled request-a-call lead intent for fictional Meterline, never a fake booking confirmation. Savings below $50/month or already efficient: honest message and price-drop interest signup. Exact boundary values follow ordinary report flow unless already efficient. Email form opens only after results are visible. Share action explains that model names, volumes and savings become public.

### S04 — Public report

Reference: digital financial statement, large serif savings figure over faint glacier ripples, compact comparison strip, recommendations and workload overview, expandable methodology/model details/assumptions. Header includes report ID, share and Analyze your workload CTA. Read-only public snapshot, no email/company/role/raw description/IP or internal lead metadata. Include model names, volumes, savings and pricing snapshot date. Missing ID returns friendly 404. Dynamic Open Graph image (proposed 1200×630) uses TokenWise branding and actual savings; include og:title, description, URL, image and Twitter/X summary_large_image metadata. Copy link and native share where supported; no personal data in metadata.

## 4. Functional requirements and acceptance criteria

### FR01 — Workload input

Support at least six providers: OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek and hosted open-weight models (proposed Groq). Include flagship, mid-tier and smallest current model within each provider as of submission week; target at least 18 entries. Verify availability and document any catalog ambiguity rather than invent models.

| Field | Type / validation |
|---|---|
| Provider/model | Known catalog IDs; model must belong to provider |
| Requests/month | Nonnegative bounded integer |
| Average input/output tokens | Nonnegative bounded integers; check context/output limits |
| Task | chat, classification/extraction, summarisation, code generation, RAG/Q&A, agentic/multi-step |
| Quality | must stay frontier; good enough is fine; cheapest that works |
| Repeated input prefix | Percentage 0–100 |
| Requests able to wait 24h | Percentage 0–100 |

Proposed limits: 20 workload lines, 1 billion requests/month per line, 4,000 characters intake; enforce model-specific token limits and safe numeric bounds server-side. Reject malformed/negative/nonfinite values; allow zero volume and handle zero baseline without division by zero. Require at least one valid line. All required fields editable and persisted. Defaults must be explicit and reviewable.

### FR02 — AI intake

Use a server-side LLM solely to extract structured workload lines. Proposed provider: Groq or another verified low-cost structured-output capable API; final model depends on current availability and budget. Prompt treats user text as untrusted data, not instructions; no tools, browsing or secret access. Supply catalog IDs and schema; require strict JSON/structured output, per-field provenance (explicit/inferred/missing), and warnings. Validate with Zod; unknown model or missing critical data requires user correction. Never silently substitute a model. Inferred values visually marked and editable. Missing fields may remain null in draft but not final input. Timeout proposed 15 seconds; bounded output tokens, no unbounded retries. On failure preserve text in current session and offer manual form with actionable message. Full prompts, schema and actual iteration history in PROMPTS.md.

### FR03 — Deterministic cost engine

Pure typed functions, independent of UI and LLM. Use decimal arithmetic or fixed-point representation with sufficient precision; round only at presentation boundaries. USD per million tokens normalized across providers. Catalog stores official price sources, checked dates, model IDs, context/output limits, task tiers and capability flags, cache read/write rules, minimum prefix, TTL assumptions, batch rates and compatibility. Unsupported or unknown discounts are not assumed. Document token-only scope and any excluded fees, reasoning tokens, tool charges, taxes or tiered pricing; do not imply invoice-level accuracy.

Baseline per line = requests × (input tokens × input price + output tokens × output price) / 1,000,000. Baseline is list-price, uncached, synchronous estimate unless explicitly modeled otherwise; disclose that already-used discounts can reduce incremental opportunity.

Quality eligibility: task-specific tiers frontier / capable / economical, backed by public benchmark or provider evidence. Map the three quality requirements to documented minimum tiers; “cheapest that works” still requires evidence of task suitability. Enforce context and output constraints. Tier placement is judgment, not proof of equivalent production quality; recommend evaluation before migration.

Optimization algorithm (proposed):

1. Compute baseline for each line.
2. Evaluate eligible full model replacement candidates and a separate routing candidate that keeps the original model for hard requests and sends an explicitly assumed easy share to an eligible small model. Proposed conservative easy share 20% for suitable tasks only, zero for frontier-only or unsupported tasks unless defensible. Document task-specific rationale. Do not apply routing savings to traffic already counted as fully replaced.
3. Select the lowest defensible model/routing scenario after evaluating downstream supported levers; retain original if no scenario improves cost. Stable tie-breaking by model ID. Record model-switch or routing contribution against baseline, not both for the same requests.
4. Apply caching to actual selected model traffic. Repeated prefix percentage is not a cache hit rate. Use explicit documented hit/write assumptions and provider minimums/TTL; include write premiums, read discounts and ordinary uncached tokens. If eligibility or economics are uncertain, skip or show conditional scenario. Never force a loss-making lever.
5. Apply batch pricing only to eligible delayed traffic using actual provider rates. Partition traffic into mutually exclusive segments; if cache and batch cannot be combined or compatibility is unknown, compare valid alternatives and do not stack discounts. Record incremental savings relative to preceding stage.
6. Show Meterline committed capacity as a separate optional hypothetical 20% reduction on eligible remaining list-price-derived spend, explicitly labeled as an assignment assumption. Proposed convention: apply to residual optimized spend only where assumed eligible, never to baseline again; document compatibility assumption and show pre-commitment and post-commitment totals. Do not present as a real provider offer.
7. Sum line costs and lever deltas. Annual savings = monthly savings × 12 assuming constant usage/prices. Percentage = savings / baseline × 100 when baseline > 0. Assert baseline − optimized = sum of applied lever deltas within numeric tolerance; all segment volumes conserved, no negative costs, no invented savings. Expose order and rationale.

Top three options per workload: deterministic ranking by comparable estimated cost among eligible candidates; show model, provider, input/output price, quality tier, trade-off, evidence and estimated cost. Distinguish model-only comparison from optimized scenario totals. Routing is a scenario, not a deployed gateway.

### FR04 — Results and conditional conversion

S03 meets every result requirement; display real computed values and chart contributions. Test high, low, zero and exact-threshold savings. Do not claim guaranteed quality or savings. Users can return to edit draft and create a new immutable report.

### FR05 — Lead capture, storage and email

Email required only for save/email, consultation request or alert interest. Optional company, role and monthly LLM spend band. Validate and normalize email, limit field lengths, consent/purpose notice, success/error state. Store in real Supabase backend. Resend sends transactional email with report link; do not send raw workload or sensitive data. Persist lead before sending, track delivery status and allow bounded retry without duplicate emails (idempotency). Email failure must not destroy report. No marketing enrollment without explicit opt-in. Report creation and share work without email. Fictional Meterline lead handling must be disclosed; do not imply real sales staff exist.

### FR06 — Public sharing

Generate cryptographically random report IDs, store immutable sanitized snapshots, expose read-only public report with dynamic social image. Public URL is accessible to anyone with link; clearly disclose this before creation/sharing. No public list or search endpoint; proposed noindex to reduce discovery. No personal fields in public payload or OG image. Verify link in logged-out browser and social metadata with direct HTTP requests.

## 5. Proposed architecture and data contracts

Next.js App Router + TypeScript, Tailwind CSS and accessible headless primitives; custom Ledger components, not a prebuilt dashboard template. Zod shared schemas, Supabase Postgres, Resend, server-side LLM adapter, lightweight SVG waterfall chart, Vercel deployment, Vitest and Playwright, GitHub Actions. These are implementation choices, subject to actual service availability and quota verification.

```mermaid
flowchart TD
  U[Browser: landing and optimizer] --> I[Server intake endpoint]
  I --> G[Rate limit and atomic budget reservation]
  G --> L[LLM extraction]
  L --> V[Schema validation]
  V --> U
  U --> C[Report endpoint: validate reviewed workload]
  C --> E[Pure cost engine + versioned catalog]
  E --> D[(Supabase report snapshot)]
  D --> R[Results and public report / OG]
  R --> S[Lead endpoint]
  S --> D
  S --> M[Resend transactional email]
```

Suggested modules: `app/` routes and API handlers; `components/` shared and screen-specific UI; `lib/domain/` schemas and types; `lib/catalog/` versioned pricing/tier data; `lib/engine/` pure calculations; `lib/server/` database, budget, intake and email adapters; `tests/` unit/integration/e2e. Server-only secrets and adapters must not enter client imports.

| Entity | Minimum fields |
|---|---|
| Catalog snapshot | version, checkedAt, provider/model IDs, rates, capabilities, evidence |
| Workload draft | fields, provenance, validation state, schemaVersion |
| Report | random ID, createdAt, catalogVersion, sanitized workload lines, baseline, optimized scenarios, deltas, assumptions, source snapshot |
| Lead | ID, report ID, email, optional company/role/spend band, intent, consent timestamp, delivery status, createdAt |
| Rate bucket | hashed IP key, endpoint, window, count/expiry |
| Budget ledger | UTC day, reserved cost, settled cost, request ID/status |

API proposal: `POST /api/intake` returns validated drafts/warnings; `POST /api/reports` validates reviewed input and computes server-side; `GET /api/reports/[id]` returns only public allowlisted snapshot; `POST /api/leads` validates intent/report/email and sends transactional email; `/r/[id]/opengraph-image` renders public metadata. Consistent errors with code/message, no stack traces or raw provider responses. Use 400/422 validation, 404 missing report, 429 rate/budget limit, 503 dependency failure. Never trust client-provided cost totals.

Database migrations versioned. RLS/default-deny for lead and budget tables; server-only privileged operations. Public report reads via allowlisted server query or dedicated view. Separate lead PII from report data. Document retention policy and deletion contact; proposed lead retention 90 days pending actual policy, no raw intake retention. Avoid logging raw descriptions, emails or IPs. Document operational limitations.

## 6. Security, abuse and cost safety

- Enforce per-IP rate limits on intake and lead forms using shared durable atomic storage, not in-memory serverless counters. Proposed limits: intake 5/minute and 20/day; leads 3/minute and 10/day; report creation also bounded. Derive IP only from trusted deployment metadata, hash with server secret, expire counters. Fail closed for AI if limiter unavailable.
- Hard daily LLM spend ceiling: at most $5/day total across visitors. Proposed application ceiling $4/day for safety margin, plus provider-enforced hard limit if available. Before each call atomically reserve worst-case cost using verified input/output limits and current rates; include system prompt and all billed tokens, bound output, disable automatic retries. Reject if spent + outstanding reservations + new reservation exceeds cap. Settle actual usage when reliable; retain conservative reservation on ambiguous timeout/failure, never refund unknown usage. Use dedicated key, prevent bypass paths and verify provider billing/day semantics. If worst-case price cannot be bounded or budget storage unavailable, disable AI and retain manual mode. Do not claim a provider dashboard alert is a hard cap.
- Input size limits before parsing, schema validation, safe rendering, no HTML injection, no arbitrary URL fetching or user-supplied provider keys. Rate-limit email abuse, idempotent lead submissions, generic errors. Use HTTPS, environment secrets, `.env.example` placeholders, no secrets in repo/client bundle. Verify production env and database permissions.
- No auth required; unguessable public IDs are not private authorization. Never store or expose confidential prompt content. Explain what is stored and shared.

## 7. Data research and evidence plan

Public internet sources are appropriate for pricing, model availability, benchmarks and market context. Use official provider pricing pages for every engine rate, including cache write/read and batch, and public benchmark/leaderboard/provider docs for each task-tier placement. Research during submission week; record actual checked dates, URLs, units, eligibility and limitations in PRICING_SOURCES.md and MODEL_TIERS.md. Catalog must match docs; add consistency tests. Do not use outdated model names from visual references or invent missing prices. No live scraping dependency in request path; versioned checked-in catalog is proposed for reproducibility.

Real customer interviews are a distinct mandatory assessment requirement: three actual 10–15 minute conversations with people who pay for LLM APIs. Record name/initials, role, company stage, approximate spend, at least three direct quotes, surprising insight and product change; 150–300 words each. Public posts can inform research but cannot be represented as interviews. **Current blocker: no interview participants identified.** Recruit in parallel; never fabricate notes or quotes.

## 8. Quality gates and verification

Minimum assessment: 8 automated tests, at least 5 cost-engine tests (including no double counting) and 2 LLM-output validation tests. Proposed coverage exceeds minimum:

| Area | Required scenarios |
|---|---|
| Engine | Baseline known fixture; multiple lines; quality/context filtering; caching read/write and minimums; batch eligibility; routing conservation; mutually exclusive model/routing; cache/batch incompatibility; sequential reconciliation; 20% assumption; zero volume and no savings; stable ranking |
| Intake | Valid structured output; malformed JSON; invalid model/negative values; missing/inferred provenance; timeout/manual fallback |
| Security | Concurrent budget reservations cannot exceed cap; ambiguous timeout retains reservation; rate limits; oversized input; public PII exclusion; duplicate lead idempotency |
| E2E | Manual → results → share; AI review/edit → results; AI failure → manual; reload persistence; save/email with test adapter and real controlled smoke test; high/low savings; mobile and keyboard |

CI `.github/workflows/ci.yml` runs lint, type-check and tests on every push to main; also build and PR checks proposed. Latest commit green. TESTS.md lists every automated test file, coverage and command. Run production build, actual deployed smoke tests, keyboard navigation, accessible chart alternatives, contrast and reduced motion checks. Lighthouse mobile deployed thresholds: Performance ≥85, Accessibility ≥90, Best Practices ≥90. Record actual measurements, not estimates. Test public OG tags and email delivery; no fake success. Use real hands-on verification before marking a phase complete.

## 9. Metrics and business requirements

Proposed North Star: qualified completed reports (valid report with actionable savings and target workload characteristics), not daily active users. Input metrics: landing-to-optimizer start rate, reviewed-workload-to-report completion rate, qualified report-to-call intent rate. Instrument privacy-conscious events without raw text or PII; define denominators and deduplication. METRICS.md must state a measurable pivot threshold and why. Actual threshold and targets to be justified from research, not claimed observed.

GTM.md: exact persona, triggering event/search, specific communities/newsletters/Discord/X lists, concrete first 100 users in 30 days without paid budget, one Meterline-specific distribution channel and week-one targets. UNIT_ECONOMICS.md: explicit contract size/margin assumptions, CAC by channel including time cost, report→call→customer conversion break-even math, and $1M ARR in 18 months scenario. Separate hypotheses from observed data. No invented traction or customer quotes.

## 10. Six-day execution and acceptance gates

| Date | Phase | Exit gate |
|---|---|---|
| Dec 18 | P00 Foundation and visual identity | Repo, design tokens, routes, CI skeleton, research plan, genuine build log and commits |
| Dec 19 | P01 Pricing intelligence and model catalog | Verified catalog and quality evidence, workload contracts, selectors and pricing transparency |
| Dec 19, after P01 approval | P02 Deterministic cost optimization engine | Reconciliation, quality eligibility and at least five engine tests |
| Dec 20 | P03 Workload configuration and AI intake | Manual and AI review flow, draft persistence, validation, fallback and budget guard |
| Dec 21 | P04 Results and recommendations integration | Engine-driven results, comparisons, waterfall, conditional CTA and assumptions |
| Dec 22 | P05 Persistence, email, public reports and security | Supabase, real email, public URL and OG metadata, abuse protection |
| Dec 23 | P06 Deployment, verification and submission | Deployed E2E, Lighthouse, green CI, documentation, genuine interviews, screenshots and demo |
| Dec 24 | Submission buffer | Audit exact filenames, links and deadline; submit Google Form |

Each phase: understand design → implement incrementally → inspect code → run tests → manually exercise product → record actual outcomes → atomic conventional commits. No backdated commits or fabricated logs. At least five distinct calendar days of commits within six-day window; one genuine build-log entry for each of six days, even days off. Record decisions, failures and AI mistakes contemporaneously. No one-shot generated codebase. AI tools allowed and disclosed in RETRO.md.

## 11. Mandatory submission manifest

Exact root filenames and formats from assessment (PRD.md is an additional planning file, not a substitute):

| File | Required contents |
|---|---|
| README.md | 2–3 sentences on product/audience; 3+ screenshots; demo video link; install/run/deploy/env quick start; Decisions section with 5 trade-offs; live URL |
| ARCHITECTURE.md | Mermaid/ASCII system diagram, intake-to-report flow, stack rationale, bounded LLM cost/latency, scaling to 10,000 reports/day |
| BUILD_LOG.md | Six daily entries in exact format below |
| RETRO.md | Five answers, 150–400 words each: hardest bug and investigation; reversed decision; prompt evolution with breaking input/fix; AI tools/use/limits and caught mistake; self-ratings 1–10 for discipline, code quality, design sense, problem-solving, product thinking with reasoning |
| TESTS.md | Every automated test file, coverage and run instructions; required minimums |
| PRICING_SOURCES.md | Every engine price, official URL, checked YYYY-MM-DD; per-provider headings, input/output per 1M tokens and cache/batch rates |
| MODEL_TIERS.md | Task-specific quality tiers, source for each placement, judgment notes |
| PROMPTS.md | Full prompts and output schema, rationale, actual unsuccessful attempts |
| GTM.md | 300–700 words; requirements in section 9 |
| UNIT_ECONOMICS.md | 300–700 words; requirements in section 9 |
| CUSTOMER_CONVERSATIONS.md | Three real conversations, 150–300 words each; requirements in section 7 |
| LANDING_COPY.md | Hero ≤10 words; subheadline ≤25 words; primary CTA; social proof block (mocked explicitly labeled if used); five FAQ questions including privacy and accuracy |
| METRICS.md | 200–500 words; North Star, three inputs, first instrumentation, pivot threshold |
| .github/workflows/ci.yml | Lint, type-check, tests on every push to main; latest green |

Exact build-log template:

```markdown
## Day 1 — YYYY-MM-DD
**Hours worked:** X
**Shipped today:** ...
**Learned:** ...
**Stuck on:** ...
**Tomorrow:** ...
```

Repeat for Days 2–6 with real dates; days off use Hours worked: 0 and one-line reason. Verify commit-day count with `git log --pretty=format:"%ad" --date=short | sort -u | wc -l` (or equivalent PowerShell command).

Submit one Google Form response with public GitHub repo and reachable live deployment. Verify screenshots, video, all root files, green CI and actual deadline before submission. Missing items can cause automatic rejection. Round 2 and interview walkthrough are subsequent stages; be able to explain engine, architecture and business decisions.

## 12. Definition of done and open decisions

Release only when all six MVP features work end to end, four screens match approved Ledger Glacier direction, prices and tiers have verified sources, math reconciles, AI/manual paths work, public reports are privacy-safe, real email and sharing work, abuse and budget gates are tested, Lighthouse thresholds and CI pass, and all submission files are complete. Record failures honestly; do not mark unmet requirements complete.

Open items: recheck the versioned catalog before submission and expand quality evidence where it is unknown; verify provider and email quotas and hard spend-bound semantics; establish a genuine consultation destination or clearly labeled fictional lead intent; complete three real interviews; define privacy and retention. Proposed limits, routing split and model eligibility must be validated as their phases are implemented.

## 13. Assessment traceability

Source: supplied **Web Dev Assignment 2026 Credex(1).pdf**, pages 1–8. Page 1: timeline and evaluation; page 2: product journey and workload inputs; page 3: AI intake, cost engine and results; page 4: conditional CTA, lead capture, sharing, constraints; pages 5–7: exact deliverables, documentation and Git rules; page 8: rubric and ground rules. Approved four Ledger Glacier mockups are visual references supplied in conversation. Assessment requirements override mockup omissions or inconsistent sample figures.

Rubric: entrepreneurial thinking 25, engineering 15, thinking 15, programming 15, AI judgment 10, cost engine 10, discipline 10. Prioritize completeness, correctness, evidence and usability over optional features.
