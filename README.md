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
4. A shared fixture keeps preview figures consistent. A separate versioned catalog supplies the current rates and model evidence for future calculations.
5. Native disclosures provide keyboard interaction with little JavaScript. The chart uses SVG with an equivalent HTML breakdown.

## Verification and submission

See [TESTS.md](TESTS.md) for commands, [ARCHITECTURE.md](ARCHITECTURE.md) for implementation boundaries, and [ASSESSMENT_CHECKLIST.md](ASSESSMENT_CHECKLIST.md) for submission status. Live deployment, final production screenshots, and a demo video are release work.

P01 includes 18 models across six provider categories. [Pricing sources](PRICING_SOURCES.md) and [Model tiers](MODEL_TIERS.md) document coverage, eligibility and the limits of the evidence. Savings calculation is planned for P02.

## P00 screenshots

| Screen | Desktop (1440 px) | Mobile (360 px) |
| --- | --- | --- |
| Landing | [Desktop](docs/screenshots/landing-1440.png) | [Mobile](docs/screenshots/landing-360.png) |
| Optimizer | [Desktop](docs/screenshots/optimizer-1440.png) | [Mobile](docs/screenshots/optimizer-360.png) |
| Example results | [Desktop](docs/screenshots/results-1440.png) | [Mobile](docs/screenshots/results-360.png) |
| Public example | [Desktop](docs/screenshots/report-1440.png) | [Mobile](docs/screenshots/report-360.png) |
