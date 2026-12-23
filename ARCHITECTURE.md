# TokenWise architecture

## Application flow

```mermaid
flowchart LR
  L[Landing] --> O[Optimizer]
  L --> R[Example analysis]
  R --> P[Public example]
  F[Illustrative fixture] --> L
  F --> R
  F --> P
  O --> D[Versioned local drafts]
  O --> I[POST /api/intake]
  I --> B[Atomic rate and budget reservation]
  B --> G[Groq strict JSON extraction]
  G --> V[Server output validation]
  V --> D
  D --> U[User review and edits]
  U --> H[POST /api/workloads]
  H --> E[Server catalog and deterministic engine]
  E --> S[Validated tab-scoped analysis snapshot]
  S --> A[Live results and conversion intent]
  A --> RS[POST /api/reports]
  RS --> E
  RS --> DB[(Supabase: immutable snapshot and private lead)]
  DB --> RP[Public report and social image]
  DB --> EM[Optional Resend delivery]
  P --> C[Clipboard action]
  RP --> C
```

Next.js App Router routes live under `src/app`. The root layout shares the navigation, footer, metadata, and self-hosted fonts. The report route serves the allowed example ID and saved immutable public reports, returning 404 for unknown IDs. The results route reads an explicit example query parameter. Presentational UI stays in server components. The optimizer editor and clipboard action use client components for browser state and APIs.

Strict TypeScript checks component boundaries. Tailwind loads the shared stylesheet and exposes selected Ledger Glacier tokens. CSS custom properties are the source for semantic roles and responsive presentation. Ripple paths share one SVG component, use per-instance gradient IDs, and sit behind real HTML content. The static decorative artwork does not trigger layout or motion.

## Report delivery and scaling

Plain-English intake → server-side extraction → schema validation and review → deterministic engine → sanitized immutable report → optional lead capture and transactional email. Manual entry uses the same reviewed workload contract and works when extraction is unavailable. Supabase stores the intake ledger, immutable report snapshots, private leads and delivery state; Groq is accessed through an isolated server adapter, and Resend handles optional email. See P05/P06 below for the implemented persistence and recovery details.

P03 implements LLM cost and latency controls. The implementation bounds input and output, enforces a timeout and per-IP limits, and reserves worst-case spend atomically against a $4 UTC-day application ceiling. Preserve manual use when extraction or spend controls are unavailable. At 10,000 reports/day, measure read/write patterns, cache public immutable snapshots, index lookups by ID, and process email through an idempotent queue if volume warrants it.

## Historical implementation notes

The following phase sections describe the decisions and milestones at the time they were made; the current delivery status is maintained in [the submission matrix](docs/SUBMISSION.md).

## Scope decisions

P00 uses the requested `/optimizer`, `/results`, and `/report/[id]` routes in place of the PRD's proposed route names. Test alignment and real price evidence take precedence over figures and model names shown in the mockups. The responsive header wraps to keep navigation visible at small widths. Reference artwork is recreated as static SVG contours.

## Implemented in P01

Versioned provider JSON and an inspected source register enter one Zod-validated catalog. Queries are deterministic and independent of React, HTTP and databases. The pricing disclosure renders from the server-side catalog and the optimizer receives only selectable IDs and labels. A documentation script regenerates pricing and tier listings from the same validated data.

Decimal strings retain provider precision. Conditional bands include explicit eligibility and an analysis prerequisite. Provider availability, product tier and task quality are separate. Unknown evidence cannot grant eligibility. A documented batch cache rate and affirmative compatibility are both required before the combined-rate check succeeds.

The workload contract accepts bounded numbers without coercion. Up to 20 lines are accepted, with at least one positive-volume line and no positive-volume line with an all-zero token estimate. The per-line limits are one billion requests and two million average tokens of either kind, further constrained by verified model limits. Average token counts cannot establish per-request fit or determine how many requests cross a pricing threshold. Editable draft strings stay in the client until P03 review and validation.

## Delivery roadmap

P00 foundation and visual identity → P01 pricing intelligence and model catalog → P02 deterministic cost optimization engine → P03 workload configuration and AI intake → P04 results and recommendations integration → P05 persistence, email, public reports and security → P06 deployment, verification and submission.

## Implemented in P02

`analyzeWorkloads(workloads, catalog, options)` validates bounded input, resolves applicable price bands, prices each workload independently, tests eligible scenarios, reconciles allocations and savings, and validates the JSON-safe result. The engine uses TypeScript, Zod and native BigInt. It has no runtime dependency on product screens, network services, credentials or time. The preview routes continue to use their illustrative UI fixture. The separate `runEngineExample` fixture exercises the actual catalog.

### Arithmetic and pricing

Money is an exact finite decimal represented internally as a BigInt coefficient and its base-ten scale. Multiplication, subtraction, addition and division by powers of ten are exact. Outputs use decimal strings without exponents. Percentage reduction is a numerator/denominator pair, with null for zero baseline. The results view rounds USD to cents and percentages to one decimal place using half-up rounding at display time. It keeps the underlying amounts intact and derives the annual value from unrounded monthly savings.

Flat rates can price average request volumes. Length thresholds need a confirmed homogeneous request profile or exact size cohorts. Scheduled entries need each cohort assigned to its published peak or off-peak period. Cohort request, input and output totals must exactly match the workload. The engine does not infer holiday allocations or hidden reasoning volumes. Billed output usage must include reasoning when applicable. Real migration estimates need candidate-specific measurements when token counts differ by model.

Current spend uses a confirmed standard list-price plan or caller-supplied comparable observed monthly token spend, with its evidence label and existing techniques. Observed costs have no fabricated input/output split. Unknown current utilization can expose an illustrative standard baseline, but produces no confirmed selected scenario or aggregate. Idle zero-request lines have zero token cost. Any unresolved line makes aggregate amounts unavailable.

### Eligibility and scenarios

Available alternative models need evidence-backed task quality, confirmed request fit within known limits, required capability flags, and resolvable pricing. User quality minimums control eligibility. Cheaper eligible standard alternatives are returned in cost order with stable model-ID tie breaks, up to three. Provider lineup tier does not affect eligibility. The calculations cover standard text token billing. Capability flags gate candidate compatibility and do not price additional modalities or tools.

The search evaluates current spend, eligible single-model setups and an explicitly supplied routing plan. It compares standard, cache, batch, disjoint cache with batch, and combined-rate variants. Route and batch shares apply uniformly to each supplied cohort. Routing fractions must sum exactly to 100%, and the caller provides segmentation rationale. The search does not optimize the route split or infer correlations between request size, peak traffic and batch eligibility.

Cache profiles specify a confirmed eligible prefix, lifetime, read/write shares of eligible prefix traffic and storage token-hours where needed. The engine charges ordinary input, cache reads, cache writes and storage separately. Combined pricing requires affirmative compatibility and each applicable combined rate. Groq cache precision and Flash-Lite cache creation billing are unresolved, so those cache proposals are excluded. Existing observed discounts remain in the starting spend and their levers are excluded from new claims.

Meterline's optional 20% simulation applies to the explicitly eligible portion of current synchronous list-price text spend. Its comparison scenario has separate financial fields. The commercial scenario excludes provider optimization and existing commitments. Selection prefers lower monthly cost, then fewer techniques, then stable IDs.

### Reconciliation

For confirmed standard spend, a waterfall follows model replacement or routing, caching, then batching. Each step prices the intermediate setup and claims the incremental difference. An observed baseline or an intermediate that would increase spend uses grouped attribution. The commercial path uses a separate commitment step. The engine verifies request and token conservation, cache partitions, the selected cost, the step chain and aggregate savings. Aggregate results sum exact workload amounts and use the aggregate baseline to calculate reduction. Aggregate waterfall rows sum workload-level attributions.

## P02 engine contract

`analyzeWorkloads(rawWorkloads, catalogSnapshot, rawOptions)` validates the injected catalog and workloads and accepts optional refinements keyed by workload ID. The engine resolves traffic and prices in `pricing.ts` and `baseline.ts`, checks candidate quality, limits and capabilities in `eligibility.ts`, evaluates model and traffic allocations in `scenarios.ts`, prices cache and batch in `optimizations.ts`, and checks conservation and savings in `reconciliation.ts`. Zod validates the JSON-safe schema version 2 result. The engine has no React, database, HTTP, clock or LLM dependency.

### Estimate and eligibility

Quick mode accepts the eight assessment workload fields and a stable workload ID. Standard list pricing is the assumed baseline when current utilization is unknown. Length bands use a labeled homogeneous approximation, and average-only model fit stays provisional. Unknown peak/off-peak allocation yields two explicit schedule quotes without selecting a schedule. Missing billed reasoning counts yield visible-output estimates. A repeated prefix supplies eligible volume and never supplies a hit rate. Batch uses the stated eligible share and up to 24 hours by default. Cohort and route splits estimate a uniform allocation unless the supplied cohort data establishes the actual shape.

Refined options support a standard or observed baseline, exact size cohorts or caller-confirmed homogeneous traffic, per-cohort periods, billed output confirmation, capability requirements, confirmed cache measurements and routing splits. Observed spend carries its evidence label and existing optimizations. Compare only like-for-like token charges. Projected plans use catalog conditions, and existing discounts or contracts require separate validation before migration. Taxes, tool fees, regional charges and other non-token items are outside the forecast.

Evidence-backed task tiers gate alternatives independently of product tier. Lower-priced candidates rank by exact cost then model ID, up to three. A mixed route retains the current model for difficult traffic, can include an explicitly hypothetical share, and requires every alternate target to meet the same quality and capability gates and cost less at standard rates. The original model's established role does not require a new task-tier classification. Cache rates and batch rates stack only when verified for the same traffic. Otherwise the plans compete or use disjoint traffic.

### Money, completeness and integration

Native BigInt decimal arithmetic preserves finite USD values as strings. Each cost row prices one allocated request and token slice. The engine verifies request and token conservation, the cache partition and eligible-prefix bounds, and the sum of row charges plus storage. The waterfall prices real intermediate configurations and groups adjustments where standalone attribution would mislead. Monthly savings are the baseline minus selected provider cost, annual savings are twelve times monthly savings, and exact reduction is a ratio that is null when the baseline is zero. Display code can round the final values.

The top-level and per-workload `status` fields describe pricing coverage and provisional estimates. `savingsStatus` distinguishes positive, evaluated zero, conditional, insufficient information, unsupported pricing and invalid input. A numeric zero alongside unresolved opportunities states the evaluated saving so far. `partialTotals` names the number of priced lines when some workloads lack a usable cost. `alternatives`, `scenarios`, `waterfall`, `opportunities`, `rejected`, assumptions and evidence IDs support a traceable result.

`meterline.monthly` and `meterline.annual` expose baseline, selected provider cost and savings, eligible remaining spend, discount, final spend and combined savings. Omitted commitment options produce no simulation. The legacy `eligiblePercentOfStandardSpend` option remains accepted as an alias for the share of remaining spend. Provider totals and provider scenario ordering are independent of Meterline.

P03 supplies reviewed workloads with stable catalog IDs and explicitly entered refinements. P04 renders the status and assumptions alongside each estimate and preserves source and row details for verification. A later server-authoritative report can re-run the same interface against the recorded catalog version.

## Implemented in P03

Drafts carry editable strings, per-field provenance and a review flag. Missing values stay empty until entered. Only versioned structured drafts and provenance flags go to local storage. Browser hydration restores validated storage after mount. Model lists are scoped to the chosen provider. Changing a provider clears the model, and edits reopen the review requirement on extracted drafts. Advanced cost assumptions are entered per submission. The handoff also accepts P02's detailed traffic cohorts and routing options from programmatic callers.

`POST /api/intake` reads at most 8 KiB of JSON and accepts a description up to 4,000 characters. It requires trusted Vercel ingress, a dedicated server-side Groq key and a functioning Supabase ledger. The adapter makes one non-streaming request with a 15-second deadline. Runtime validation rejects unsupported catalog references, extra properties, invalid values and excessive output. The browser appends drafts and requires review.

The ledger serializes reservation and settlement through a PostgreSQL transaction-scoped advisory lock. It admits up to five paid attempts per rolling minute and twenty per UTC day per HMAC-protected IP. The reservation bounds the complete accepted input context at 131,072 tokens and output at 2,048 tokens. Using standard prices, it is rounded up to 23,020 microdollars. The calculation admits requests only under the 4,000,000-microdollar cap. The reservation and settlement functions are restricted to the Supabase service role. Request IDs make duplicate reservation and repeated settlement safe. Successful usage is settled conservatively at standard rates. A timeout, uncertain charge or lost settlement retains the full hold, including after UTC rollover. The last two minutes of the UTC day reject new reservations. Review ambiguous holds against provider records before releasing them administratively.

`POST /api/workloads` validates handoff version 1, the server-owned catalog version, workload lines and keyed options. The engine preserves schema version 2 and returns its full conditional status, partial totals, and evidence. A workload set needs at least one positive request count. Idle lines within such a set and positive-volume zero-cost baselines remain valid. Unknown required capabilities can leave savings insufficient, and invalid cache allocations retain baseline details while invalidating optimization evaluation.

At 10,000 reports/day, the shared ledger is independent of report storage. Keep the reservation transaction short and monitor lock waits, unconfirmed holds and table growth. Retain unresolved holds until reconciled and use a reviewed retention policy for settled rows. Later phases can cache immutable reports and queue email independently.

## Implemented in P04

The editor validates the reviewed handoff and submits it to `POST /api/workloads`. The route runs the P02 engine against the server-owned catalog and normalizes private evidence and routing notes before calculation. The editor validates the entire response and stores a version-1 analysis snapshot containing the accepted inputs, the schema-version-2 result, current catalog version and analysis timestamp. Workloads are joined by stable ID. A successful calculation replaces the prior snapshot and navigates to `/results`. Validation, server or network errors preserve drafts and the prior timestamped analysis.

The latest snapshot lives in `sessionStorage` within a 1.5 million character storage limit. When storage is denied or the snapshot exceeds the limit, the current page session retains it in memory and displays a reload warning. Stale versions, mismatched catalog versions and corrupted state require recalculation. The editor's draft storage is independent. Advanced controls apply to the submitted run and reopening the editor loads the ordinary drafts. The example query is an explicit separate mode.

Financial presentation rounds once using integer decimal arithmetic. Amounts below one cent are labeled as sub-cent and unavailable totals stay unquantified. The provider waterfall renders the engine's before, after and savings values, with decimal scaling used only for chart geometry. The chart has a textual equivalent. Partial results expose only the priced subset and its line-level steps. Meterline uses its separate commercial scenario based on eligible remaining spend.

The conversion selector compares unrounded provider savings with the strict monthly boundaries of $50 and $1,000. Evaluated zero has its own copy, and unknown or partial results prioritize refinement. A hypothetical-only threshold crossing gets a separate explanation. Disabled controls identify the future consultation, price-drop and report actions.

P05 should accept reviewed handoff version 1 and a typed conversion intent, rerun the deterministic engine on the matching server-owned catalog, and create its own durable timestamp, sanitized report and lead records. Browser snapshots and client totals are presentation state. The P04 routes expose no private share link or submission success state.

## P05 public reports

The save endpoint accepts a strict reviewed handoff and recalculates it with the current catalog and deterministic engine. It projects an allowlisted snapshot with historical evidence, numeric line IDs, and separate provider and hypothetical Meterline amounts. The private database schema separates immutable snapshots, admission keys, contact and purpose consent, email deliveries, and abuse counters. The report, lead, and outbox writes share one transaction. Anonymous access goes through a read-only application route and a narrowly scoped server RPC. Random 192-bit IDs are bearer links. The public page and generated Open Graph image read the persisted projection.

Admission is limited to five attempts per rolling minute and twenty per UTC day per trusted IP. Delivery limits are two per rolling minute and eight per UTC day per IP, and two per rolling minute and three per UTC day per recipient. Database locks make admissions and leases atomic. Fingerprints are keyed HMACs. Report creation and email recovery require same-origin requests. The separate AI ledger retains its $4 UTC-day reservation and settlement cap.

Email dispatch uses a one-minute lease, up to three claims, and a 23-hour recovery window inside Resend's 24-hour idempotency window. Each delivery freezes its sender and canonical URL and sends with a stable idempotency key. An accepted state indicates provider acceptance. Timeouts and lost acknowledgments give an ambiguous state, with recovery when eligible. Reports are available immediately after database persistence.

Reports persist until authorized removal. An administrator can remove a specific report within a transaction, cascading contact and delivery records and revoking the share URL. Review the data retention policy before launch. After applicable rate and recovery windows, operators can prune stale rate and unused admission rows via a privileged maintenance connection. No automatic marketing delivery or consultation scheduling is provided.

## P06 report compatibility and recovery

Version 2 adds allowlisted calculation context to newly written reports. Both versions are parsed explicitly from the same immutable database table. Version 1 rows retain their original content. Recovery checks an opaque, session-scoped submission capability and returns a public receipt or a recoverable status, with no contact fields. Completed replay exits before engine execution. A short engine lease limits concurrent work on an in-flight attempt. Initial creation, recovery and email dispatch have independent counters and the deployment cap covers all outbound attempts.

```mermaid
flowchart LR
  B[Browser] --> V[Reviewed workload validation] --> E[Deterministic analysis] --> P[Public report projection]
  P --> D[(PostgreSQL snapshots and private contacts)] --> R[Public report and social image]
  D --> L[Email lease] --> M[Resend]
  B --> I[Trusted ingress] --> A[PostgreSQL budget reservation] --> G[Groq]
  G --> Z[Independent validation] --> U[Editable draft and user review] --> V
```

Next.js supplies routes and server rendering for public previews, and TypeScript plus runtime validation enforce boundaries between reviewed input, internal analysis and the public view. Individual RPCs time out after 4.5 seconds and Resend after seven seconds. The intake ledger reserves worst-case usage against a $4 UTC ceiling below the assessment's $5 limit. At 10,000 reports per day, measure lock wait, report size, PostgREST latency and write amplification before splitting locks by quota key. A durable delivery worker could isolate outbound latency, and public render caching would need a deliberate revocation policy. This volume has not been load-tested.

## P07A catalog compatibility

The December 20 audit added GPT-6.2 Sol's independent 922,000-token input cap as catalog metadata. The shared workload validator checks the current model's limits and candidate eligibility checks each cohort against the candidate limits before cost comparison. The release keeps its stable IDs and pricing equations. Versioned drafts may be reviewed and reanalyzed against the current catalog. Saved public reports read their persisted schema-versioned snapshots, so updated limits do not reprice a saved report. The Groq reserve remains independently bounded by the full documented context and configured completion ceiling at uncached rates.

## P07B font and layout decisions

The mobile header reserves distinct rows for the brand and primary action, and for navigation. The former flex layout could insert an extra row while the fallback font was active. The existing Geist and Instrument Serif Latin files are self-hosted through Next.js local fonts. Preloads and metric-adjusted fallback faces reduce changes in text wrapping. The narrow landing heading reserves its observed three-line size while fonts load. The ripple is a static, positioned illustration. It moved with the hero rather than initiating the shift. See the [performance audit](docs/P07B_PERFORMANCE_AUDIT.md).
