# TokenWise

TokenWise is a free, no-login LLM API cost optimizer for developers and engineering leads who own an AI product's monthly API bill. It compares published model prices and workload requirements, calculates eligible optimization scenarios deterministically, and creates a shareable report with transparent assumptions. AI is used only for optional plain-English workload extraction, not financial calculations.

**[Live application](https://token-wise-three.vercel.app/) · [Example report](https://token-wise-three.vercel.app/report/example) · [Submission evidence](docs/SUBMISSION.md)**

## What you can do

1. Add one or more workloads manually, or extract editable drafts from a plain-English description.
2. Review model, task, quality, request volume, token estimates, repeated-prefix share and batch eligibility.
3. Analyze the workload to see current and optimized monthly spend, annual savings, eligible alternatives and a reconciled savings waterfall.
4. Compare replacement, caching, batching and mixed routing. The fictional Meterline 20% scenario is presented separately from provider savings.
5. Save a public report without an account; optionally request a report email or separately consent to consultation or price-drop interest.

The catalog version `2026-12-20.1` has 18 models, six provider families, 44 sources and 29 model-task classifications. Four families have three documented tiers; DeepSeek and Groq have two qualifying tiers each. Estimates are not promises of realized savings or equivalent model quality.

## Screenshots

Representative application captures; numerical scenarios are synthetic.

**Landing**

![TokenWise landing page](docs/screenshots/p07b-landing-1440.png)

**Live optimization results**

![TokenWise financial results and optimization breakdown](docs/screenshots/live-results-1440.png)

**Public report**

![TokenWise saved public report](docs/screenshots/p06-public-1440.png)

[Optimizer](docs/screenshots/optimizer-1440.png) · [Mobile results](docs/screenshots/live-results-360.png) · [Mobile report](docs/screenshots/p06-public-360.png) · [Social card](docs/screenshots/p06-og.png)

## Quick start

Use Node.js 24 (CI) or Node.js 22+ and npm. Clone the repository, install dependencies, and start the development server.

```sh
git clone https://github.com/Abhiix0/token-wise.git
cd token-wise
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Manual analysis and illustrative routes require no credentials. To run a production build locally:

```sh
npm run build
npm start
```

On PowerShell systems that block npm scripts, use `npm.cmd`.

### Environment variables

Copy [.env.example](.env.example) to `.env.local` if needed. Leave all values empty for manual-only local development. Configure real integration secrets **server-side only** in Vercel Production.

| Variable | Purpose |
| --- | --- |
| `GROQ_API_KEY` | Dedicated token-billed extraction key |
| `INTAKE_SUPABASE_PROJECT` | Supabase 20-character project reference |
| `INTAKE_SUPABASE_SECRET_KEY` | Privileged server-only Supabase secret |
| `INTAKE_IP_SECRET` | Stable random secret for intake rate-limit fingerprints |
| `TOKENWISE_ORIGIN` | Canonical production HTTPS origin |
| `REPORTS_IP_SECRET` | Independent stable random report fingerprint secret |
| `RESEND_API_KEY` | Transactional email secret |
| `RESEND_FROM` | Authorized sender on a verified domain for general delivery |

`REPORTS_LOCAL_RPC_ORIGIN` and `REPORTS_LOCAL_RPC_JWT` are for the loopback-only integration harness, not production. Never commit populated environment files or expose secrets to the browser.

### Deploy

1. Connect the public GitHub repository to Vercel, select `main`, and use Node.js 24.
2. For hosted extraction/report storage, apply the three checked-in Supabase migrations in order to the authorized project.
3. Set the server-only variables above in Vercel Production; keep paid features disabled in Preview and Development. Configure Resend only with an authorized sender.
4. Deploy and check the canonical origin, manual analysis, report access and configured integrations using [the release runbook](docs/RELEASE.md).

The application uses trusted ingress, per-IP quotas, and a shared ledger with a $4 daily AI budget. Do not emulate Vercel ingress on a directly accessible origin or share a key across enabled deployments without the same ledger.

## Routes and architecture

| Route | Purpose |
| --- | --- |
| `/` | Landing, provider coverage, pricing disclosures and FAQ |
| `/optimizer` | Persistent editable workload drafts and optional AI extraction |
| `/results` | Latest reviewed analysis in the current tab |
| `/results?example=1` | Clearly labeled illustrative results |
| `/report/example` | Illustrative public report |
| `/report/<id>` | Immutable saved report; unknown IDs return 404 |

Next.js App Router and TypeScript power the UI and server handlers. The Zod-validated extraction adapter feeds human-reviewed inputs into a pure TypeScript engine using exact arithmetic and a versioned catalog. Supabase handles durable reservations, private contacts and public report snapshots; Resend handles optional transactional delivery. See [ARCHITECTURE.md](ARCHITECTURE.md).

## Decisions

| Trade-off | Why |
| --- | --- |
| AI extraction, deterministic pricing | Language models help interpret unclear inputs, but exact billing logic is testable and does not depend on a generative response. |
| Versioned, evidence-based catalog instead of universal model rankings | Task-specific eligibility and source dates make recommendations auditable; unknown capabilities and unsupported prices remain unknown. |
| Immutable public snapshots instead of recalculation on every view | Historical reports retain their figures and assumptions even when provider prices change; privacy and report lifecycle need explicit operational controls. |
| Optional advanced inputs instead of requiring detailed billing exports | Quick estimates are immediately useful, while refined cache, billing and routing assumptions permit stronger claims without hiding uncertainty. |
| Shared atomic budget and rate limits instead of client-only throttling | Concurrent requests across server instances cannot independently reserve the same daily budget; manual analysis remains available if paid services fail. |

## Verification

After installation, follow the [test inventory and verification commands](TESTS.md). The [CI workflow](.github/workflows/ci.yml) runs on pushes to main.

Disposable database integration requires Docker: `npm run test:reports:db -- --browser` and `node scripts/test-intake-ledger.mjs` (see [TESTS.md](TESTS.md) for prerequisites). No production credentials are needed for these suites.

On December 23 the release checks passed 135 unit tests, 36 ordinary browser tests, three database-backed browser scenarios and both disposable database suites. The production dependency audit reported zero advisories. Deployed mobile Lighthouse CLI scores were 75, 89 and 89 for Performance and 100 on every run for Accessibility and Best Practices. [Dated verification](docs/PRODUCTION_VERIFICATION.md) · [CI history](https://github.com/Abhiix0/token-wise/actions/workflows/ci.yml)

The December 23 median met the three thresholds. One run fell below 85 for Performance. The latest Google-hosted PSI attempts on December 22 returned no score.

## Privacy and limitations

Manual drafts remain in the browser; AI-assisted descriptions are sent to Groq. Public reports disclose the workload and estimates to anyone with the link. Contact details and raw descriptions are not in the public snapshot. The owner-confirmed onboarding-sender test succeeded; arbitrary-recipient delivery requires a verified Resend domain and independent acceptance. See [operational privacy](docs/RELEASE.md#operational-privacy).

## Assessment documents

| Engineering | Product and discovery |
| --- | --- |
| [Architecture](ARCHITECTURE.md) | [Go-to-market](GTM.md) |
| [Build log](BUILD_LOG.md) | [Unit economics](UNIT_ECONOMICS.md) |
| [Development log](DEVLOG.md) | |
| [Development log](DEVLOG.md) | |
| [Retrospective](RETRO.md) | [Customer conversations](CUSTOMER_CONVERSATIONS.md) |
| [Tests](TESTS.md) | [Survey evidence](docs/CUSTOMER_RESEARCH.md) |
| [Pricing sources](PRICING_SOURCES.md) | [Landing copy](LANDING_COPY.md) |
| [Model tiers](MODEL_TIERS.md) | [Metrics](METRICS.md) |
| [Prompts and schema](PROMPTS.md) | [Assessment checklist](ASSESSMENT_CHECKLIST.md) |

[Submission handoff](docs/SUBMISSION.md) records the exact assessment requirements, verification evidence and outstanding owner actions.
