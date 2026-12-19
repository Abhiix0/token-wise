# TokenWise

TokenWise is a free, no-login LLM cost optimization tool for developers and engineering leads who pay for model APIs. The current preview lets you browse official provider rates, draft workloads against available models, and explore illustrative savings and a public report.

## Quick start

Requires Node.js 22 or later and npm. On PowerShell systems that block npm scripts, use `npm.cmd`.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. The preview requires no environment variables. For a Vercel preview, import the repository as a Next.js project and use the default install and build settings.

## Preview routes

| Route | Preview behavior |
| --- | --- |
| `/` | Landing page, model coverage and expandable pricing disclosures |
| `/optimizer` | Editable example prompts and in-memory drafts with dependent provider and model selectors |
| `/results` | Empty state |
| `/results?example=1` | Illustrative savings, waterfall, and recommendations |
| `/report/example` | Public example with link copying |
| `/report/<unknown>` | Friendly HTTP 404 |

## Decisions

1. App Router keeps informational screens server-rendered and supports fixed example routes and future public snapshots. Interactive editors use small client boundaries.
2. Custom Ledger Glacier styles cost more design time than a template and give the four pages a consistent editorial layout.
3. Self-hosted font packages add dependencies and keep font delivery independent of an external runtime service.
4. A shared fixture keeps preview figures consistent. The deterministic engine consumes a versioned catalog of rates and model evidence.
5. Native disclosures provide keyboard interaction with little JavaScript. The chart uses SVG with an equivalent HTML breakdown.

## Verification and submission

See [TESTS.md](TESTS.md) for commands, [ARCHITECTURE.md](ARCHITECTURE.md) for implementation boundaries, and [ASSESSMENT_CHECKLIST.md](ASSESSMENT_CHECKLIST.md) for submission status. Live deployment, final production screenshots, and a demo video are release work.

P02 exposes a standalone deterministic engine through `analyzeWorkloads(workloads, catalog, options)`. Catalog `2026-12-19.3` includes 18 models across six provider categories. Quick estimates use ordinary workload fields. Optional inputs refine billing, traffic and eligibility assumptions. Meterline is an explicitly hypothetical calculation on eligible remaining spend. The public results and report routes still use illustrative data. P03 adds manual and AI-assisted workload configuration. P04 live results integration is pending. [Pricing sources](PRICING_SOURCES.md) and [Model tiers](MODEL_TIERS.md) document coverage and evidence.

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

On `/optimizer`, add manual workload cards or select **Extract workloads** to append AI-generated drafts. Example prompts only fill the description box. Review and edit all extracted fields, including missing percentages. **Validate workloads** sends the reviewed configuration to the server-owned catalog and deterministic engine. Draft fields persist locally, and **Clear workload drafts** removes them. The description and advanced assumptions stay out of reload storage.

Manual mode requires no environment variables. Paid extraction requires a trusted Vercel deployment and one shared Supabase ledger. Apply [the intake migration](supabase/migrations/20261219195000_intake_ledger.sql) to an authorized project. Configure these server-only values using the deployment secret settings.

| Variable | Value |
| --- | --- |
| `GROQ_API_KEY` | Dedicated Groq extraction key |
| `INTAKE_SUPABASE_PROJECT` | The 20-character Supabase project reference |
| `INTAKE_SUPABASE_SECRET_KEY` | Server-side Supabase secret key beginning with `sb_secret_` |
| `INTAKE_IP_SECRET` | Stable, randomly generated secret of at least 32 characters, shared across replicas |

Vercel must supply the trusted ingress header. Keep the variables blank for local manual use. Do not emulate the Vercel flag on an origin that accepts direct requests. All enabled environments sharing a provider key must share the same ledger. Use a standard token-billed Groq project for the documented rates. Run the ordinary verification checks without provider credentials. Once credentials and the ledger are authorized, send one short, non-sensitive example through the trusted deployment and compare Groq-reported usage to its settled ledger row. [Prompts and response contract](PROMPTS.md)

## P00 screenshots

| Screen | Desktop (1440 px) | Mobile (360 px) |
| --- | --- | --- |
| Landing | [Desktop](docs/screenshots/landing-1440.png) | [Mobile](docs/screenshots/landing-360.png) |
| Optimizer | [Desktop](docs/screenshots/optimizer-1440.png) | [Mobile](docs/screenshots/optimizer-360.png) |
| Example results | [Desktop](docs/screenshots/results-1440.png) | [Mobile](docs/screenshots/results-360.png) |
| Public example | [Desktop](docs/screenshots/report-1440.png) | [Mobile](docs/screenshots/report-360.png) |
