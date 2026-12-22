# TokenWise

TokenWise is a free, no-login LLM cost optimization tool for developers and engineering leads who pay for model APIs. Browse published provider rates, configure your workloads, and run a live estimate with recommendations and pricing evidence.

## Quick start

Requires Node.js 22 or later and npm. On PowerShell systems that block npm scripts, use `npm.cmd`.

```sh
npm ci
npm run dev
```

Open [the local application](http://localhost:3000). Manual analysis requires no environment variables. Hosted extraction, report storage and email use the server configuration in the [release runbook](docs/RELEASE.md).

## Application routes

| Route | Behavior |
| --- | --- |
| `/` | Landing page, model coverage and expandable pricing disclosures |
| `/optimizer` | Persistent reviewed drafts, optional AI extraction and server-authoritative analysis |
| `/results` | Latest analysis in this tab, with a genuine empty state |
| `/results?example=1` | Illustrative savings, waterfall, and recommendations |
| `/report/example` | Public example with link copying |
| `/report/<id>` | Public historical snapshot when saved. Unknown identifiers return HTTP 404 |

## Decisions

1. App Router keeps informational screens server-rendered and supports fixed examples and durable public snapshots. Interactive editors use small client boundaries.
2. Custom Ledger Glacier styles cost more design time than a template and give the four pages a consistent editorial layout.
3. Self-hosted font packages add dependencies and keep font delivery independent of an external runtime service.
4. A shared fixture keeps illustrative figures consistent. The deterministic engine consumes a versioned catalog of rates and model evidence.
5. Native disclosures provide keyboard interaction with little JavaScript. The chart uses SVG with an equivalent HTML breakdown.

## Verification and submission

See [TESTS.md](TESTS.md) for commands, [ARCHITECTURE.md](ARCHITECTURE.md) for implementation boundaries, and [ASSESSMENT_CHECKLIST.md](ASSESSMENT_CHECKLIST.md) for submission status. Production is live. The owner-recorded demo video remains pending.

P02 exposes a standalone deterministic engine through `analyzeWorkloads(workloads, catalog, options)`. The active catalog `2026-12-20.1` has 18 models across six provider families, 44 sources and 29 task classifications. Historical reports keep their saved catalog and figures. Quick estimates use ordinary workload fields. Optional inputs refine billing, traffic and eligibility assumptions. Meterline is an explicitly hypothetical calculation on eligible remaining spend. P03 adds manual and AI-assisted workload configuration. P04 renders live results and retains separate illustrative example routes. [Pricing sources](PRICING_SOURCES.md) and [Model tiers](MODEL_TIERS.md) document coverage and evidence.

Run the local verification gates with Node.js 22 or later.

```sh
npm ci
npm run lint
npm run type-check
npm test
node --experimental-strip-types scripts/catalog-docs.mjs --check
npm run build
npx playwright install chromium
npm run test:browser
git diff --check
```

## Workload intake

On `/optimizer`, add manual workload cards or select **Extract workloads** to append AI-generated drafts. Example prompts only fill the description box. Review and edit all extracted fields, including missing percentages. **Analyze workload** sends the reviewed configuration to the server-owned catalog and deterministic engine, then opens `/results`. Draft fields persist locally, and **Clear workload drafts** removes them. The latest reviewed result survives a reload in the same tab. Raw descriptions and private evidence notes stay out of results storage.

Manual mode requires no environment variables. Paid extraction requires a trusted Vercel deployment and one shared Supabase ledger. Apply [the intake migration](supabase/migrations/20261219195000_intake_ledger.sql) to an authorized project. Configure these server-only values using the deployment secret settings.

| Variable | Value |
| --- | --- |
| `GROQ_API_KEY` | Dedicated Groq extraction key |
| `INTAKE_SUPABASE_PROJECT` | The 20-character Supabase project reference |
| `INTAKE_SUPABASE_SECRET_KEY` | Server-side Supabase secret key beginning with `sb_secret_` |
| `INTAKE_IP_SECRET` | Stable, randomly generated secret of at least 32 characters, shared across replicas |

Vercel must supply the trusted ingress header. Keep the variables blank for local manual use. Do not emulate the Vercel flag on an origin that accepts direct requests. All enabled environments sharing a provider key must share the same ledger. Use a standard token-billed Groq project for the documented rates. Run the ordinary verification checks without provider credentials. Once credentials and the ledger are authorized, send one short, non-sensitive example through the trusted deployment and compare Groq-reported usage to its settled ledger row. [Prompts and response contract](PROMPTS.md)

## Screenshots

Current landing captures: [mobile](docs/screenshots/p07b-landing-390.png) and [desktop](docs/screenshots/p07b-landing-1440.png). The snapshots below document the original foundation.

| Screen | Desktop (1440 px) | Mobile (360 px) |
| --- | --- | --- |
| Landing | [Desktop](docs/screenshots/landing-1440.png) | [Mobile](docs/screenshots/landing-360.png) |
| Optimizer | [Desktop](docs/screenshots/optimizer-1440.png) | [Mobile](docs/screenshots/optimizer-360.png) |
| Example results | [Desktop](docs/screenshots/results-1440.png) | [Mobile](docs/screenshots/results-360.png) |
| Public example | [Desktop](docs/screenshots/report-1440.png) | [Mobile](docs/screenshots/report-360.png) |

## Live results

The results page distinguishes conditional, partial, evaluated-zero and unquantifiable estimates. It shows provider savings and any hypothetical Meterline scenario independently. Review the waterfall and model evidence, return to your saved workload drafts to recalculate, or clear the tab's saved analysis. Paid AI configuration is optional for this journey.

Live-result screenshots are available at [desktop](docs/screenshots/live-results-1440.png) and [mobile](docs/screenshots/live-results-360.png). The public example remains at `/report/example`.

## Save and share a report

Review an analysis, choose **Save report**, and acknowledge that anyone with the link can open it. Email is optional. A qualifying result can also record separately consented fictional Meterline consultation or price-drop interest. Launching the app without report configuration leaves the analysis available.

For hosted operation, apply the [intake ledger](supabase/migrations/20261219195000_intake_ledger.sql), [public reports](supabase/migrations/20261219212000_public_reports.sql), and [report recovery](supabase/migrations/20261219224500_report_recovery.sql) migrations in order using the release runbook. Set the existing server-only Supabase settings, `REPORTS_IP_SECRET` and the canonical HTTPS `TOKENWISE_ORIGIN`. Set `RESEND_API_KEY` and `RESEND_FROM` for a verified sender. Configure the existing P03 variables separately for authenticated Groq extraction. Use `npm run test:reports:db` for disposable local PostgreSQL and PostgREST. Add `-- --browser` after `npm run build` and Chromium installation for the browser integration. The test adapter accepts only loopback origins and is disabled on Vercel.

## Deployment and evidence

TokenWise is designed for engineering leads who own the monthly LLM API bill for an early-stage AI product. The [release runbook](docs/RELEASE.md) covers deployment, secure configuration, migrations and acceptance. The [production application](https://token-wise-three.vercel.app/) is live. The owner-recorded demo link is pending. [Production evidence](docs/PRODUCTION_VERIFICATION.md) distinguishes historical hosted checks from current smoke verification.

| Results | Public report | Social preview |
| --- | --- | --- |
| [Live results](docs/screenshots/p06-live-save.png) | [Mobile report](docs/screenshots/p06-public-360.png) | [Generated card](docs/screenshots/p06-og.png) |

The engine uses exact decimals so subtotals reconcile across stacked optimizations. Independent validation makes extraction useful without making it responsible for pricing. Per-task evidence enables narrower claims than a universal quality ranking. Immutable snapshots retain checked prices and assumptions when the catalog changes. The public projection lets visitors share an analysis without sharing their contact details. Atomic admission and delivery controls cap paid requests across concurrent server instances.

The current catalog contains 18 models across six provider families. The [P07A catalog audit](docs/P07A_CATALOG_AUDIT.md) explains the remaining DeepSeek and Groq middle-tier coverage gaps. The historical Resend test verified one authorized inbox on the onboarding domain. General public delivery remains unverified.

## Assessment handoff

See the [submission package](docs/SUBMISSION.md) for release checks and outstanding owner evidence. Server configuration names are listed in [.env.example](.env.example).


Manual analysis needs no credentials. For hosted integrations, configure GROQ_API_KEY, INTAKE_SUPABASE_PROJECT, INTAKE_SUPABASE_SECRET_KEY, INTAKE_IP_SECRET, TOKENWISE_ORIGIN, REPORTS_IP_SECRET, RESEND_API_KEY and RESEND_FROM on the server. REPORTS_LOCAL_RPC_ORIGIN and REPORTS_LOCAL_RPC_JWT are for the local integration harness.
