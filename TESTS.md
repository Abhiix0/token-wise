# Tests

```sh
npm ci
npm run lint
npm run type-check
npm test
node --experimental-strip-types scripts/catalog-docs.mjs --check
npm run build
npx playwright install chromium
npm run test:browser
```

Playwright starts the production build on 127.0.0.1:3100. CI installs Chromium system dependencies on Linux and retains failure traces.

| File | Coverage |
| --- | --- |
| `tests/unit/example.test.ts` | Reconciliation of the shared illustrative fixture |
| `tests/unit/catalog.test.ts` | Catalog integrity, duplicate IDs, source scope, exact rates and units, unavailable features, conditional bands, cache compatibility, task evidence and ordering |
| `tests/unit/workload.test.ts` | Valid workloads, provider/model agreement, invalid numbers, percentages, positive aggregate volume and model limits |
| `tests/browser/foundation.spec.ts` | Landing and CTA, editable examples, manual add/edit/collapse/remove, results empty and example states, report disclosures and 404, keyboard focus and skip, overflow at 320, 360, 768, 1440 and 1920 pixels |
| `tests/browser/catalog.spec.ts` | Provider/model selection and clearing, accessible official pricing links, conditional price bands and expanded pricing at 320 pixels |
| `tests/unit/engine/baseline.test.ts` | Manually calculated input/output charges, large volumes and small decimal rates, exact request-length bands, scheduled pricing and cohort reconciliation |
| `tests/unit/engine/analyze.test.ts` | Synthetic eligibility, ranking, caching/storage, batch and routing allocations, committed capacity, observed and unknown baselines, deterministic aggregation and scenario reconciliation |
| `tests/unit/engine/production.test.ts` | Catalog-backed Opus-to-Sonnet example, DeepSeek time bands and Groq cache precision guard |

Final assessment requires at least eight automated tests including five real engine cases (P02) and two LLM output-validation cases (P03). The financial cases below satisfy the engine-test minimum. The intake and deployment sections below record subsequent verification.

### Assessment financial tests

- Standard input/output baseline plus annualization.
- Exact price bands and scheduled traffic enforcement.
- Evidence-backed replacement, token limits and capability rejection.
- Cache writes, reads, storage and no-loss selection.
- Partial batch traffic, explicit cache compatibility and disjoint allocation.
- Exact 100% routing allocation and candidate eligibility.
- Separate 20% commitment on eligible list-price spend.
- No double counting, exercised by the disjoint cache/batch waterfall and bounded mixed-fraction tests.
- Aggregate reconciliation, unresolved lines, zero denominators, and deterministic order.

To reproduce the manually worked production-price example, run `npm test -- tests/unit/engine/production.test.ts`. The workload is illustrative and the expected costs are handwritten. At 1 billion input and 100 million billed output tokens, Opus costs $6,000 per month and Sonnet costs $3,000. With 512 million eligible prefix tokens, Sonnet charges $976 uncached input, $38.40 cache reads, $320 cache writes and $1,000 output, totaling $2,334.40. Moving 40% of traffic to Sonnet's verified combined batch rates saves another $466.88. The final $1,867.52 monthly spend yields $4,132.48 monthly and $49,589.76 annual savings.

## Palette contrast

Measured with WCAG relative luminance against the CSS token values.

| Pair | Ratio |
| --- | ---: |
| Ink on Warm Ivory | 16.28:1 |
| Muted foreground on Warm Ivory | 6.64:1 |
| White on Forest Green | 9.77:1 |
| Forest Green on Soft Sage | 7.59:1 |
| Slate Blue on Warm Ivory | 5.19:1 |
| Slate Blue on Ice Mist | 4.89:1 |
| Control border on Surface | 3.73:1 |
| Disabled text on disabled surface | 5.59:1 |
| Warning text on warning surface | 6.38:1 |
| Error text on error surface | 6.23:1 |
| Ink on Glacier Blue | 10.65:1 |

Thin section dividers are decorative. Control boundaries and focus outlines use their own higher-contrast tokens.

## P00 local verification

On 2026-12-19, the production build, lint, strict type check, one Vitest test, and 12 Chromium smoke tests passed. A separate local capture passed and produced the desktop and mobile screenshots linked in README.md. The workflow YAML parsed locally. The remote Actions run and deployed Lighthouse measurements are pending. Verification ran in a temporary copy on C: after the workspace drive ran out of space during npm installation.

## P01 local verification

On 2026-12-19, a clean lockfile install, lint, strict type check, 36 Vitest tests, the production build, 14 Chromium tests, and the generated documentation check passed. P00's baseline production build and 12 browser tests also passed before implementation. The workspace drive had free space, but a locked native module blocked the workspace reinstall. Testing used an isolated Windows temporary directory with equivalent project files and the committed lockfile. GitHub Actions and deployment verification remain pending.

## P02 schema version 2 regression coverage

| File | Responsibility |
| --- | --- |
| `tests/unit/engine/baseline.test.ts` | Exact arithmetic, pricing thresholds, traffic totals and scheduled rates |
| `tests/unit/engine/analyze.test.ts` | Inputs, quick and refined estimates, model eligibility, cache and batch allocations, mixed routing, hypothetical Meterline, partial totals, serialization, deterministic selection and waterfall conservation |
| `tests/unit/engine/production.test.ts` | Independently worked Opus-to-Sonnet example, DeepSeek schedules and Groq cache precision |
| `tests/unit/catalog.test.ts` and `tests/unit/workload.test.ts` | Catalog source traceability and the reviewed workload contract |
| `tests/browser/foundation.spec.ts` and `tests/browser/catalog.spec.ts` | Production preview routes, invalid-report status, catalog navigation and responsive layout |

For an independent check, the synthetic $1,000 baseline uses two million input tokens at $400 and one million output tokens at $200. The replacement costs $600 at $200 per million input and output tokens. The provider saves $400. With 100% remaining eligibility, fictional Meterline saves a further $120, producing $480 monthly spend and $6,240 combined annual savings. At 50% eligibility the commercial saving is $60. The fixture hardcodes those amounts and verifies provider totals and waterfall remain identical when the simulation is enabled.

See README for the clean-install verification sequence. Test the production server on localhost and expect HTTP 200 for `/`, `/optimizer`, `/results`, `/results?example=1` and `/report/example`, and HTTP 404 for `/report/unknown`.

### P02 local verification on 2026-12-19

The isolated Windows copy passed `npm ci`, lint, type checking, 78 Vitest tests, the generated catalog check, the production build, Chromium installation and 14 Playwright tests. The six production HTTP checks returned the expected statuses. `git diff --check` passed. The original workspace install was blocked by a locked native CSS module. The dependency manifest and its locked versions were unchanged.

## P03 workload intake verification

- `tests/unit/engine/analyze.test.ts` covers unknown capability, invalid cache allocation with baseline retention and rejection of entirely idle workloads.
- `tests/unit/intake.test.ts` covers strict extraction, known and unknown fields, provenance, bounds, adapter options, provider failure and timeout, settlement, fail-closed behavior and authoritative handoff.
- `tests/browser/intake.spec.ts` covers manual validation, corrupted storage, reload persistence, explicit reset, reviewed engine handoff, appended and edited extraction drafts, and timeout and budget messages. Provider calls in these tests are mocked.
- `scripts/test-intake-ledger.mjs` applies the migration to a disposable PostgreSQL database and tests simultaneous reservations, prior-day holds, rate limits, role permissions, replay and settlement.

For the database test, start a disposable `postgres:18-alpine` container with a unique name and no published port. Set `POSTGRES_HOST_AUTH_METHOD=trust` only inside that isolated container. After `pg_isready` succeeds, set `TOKENWISE_TEST_PG_CONTAINER` to the container name and run `node scripts/test-intake-ledger.mjs`. Stop the container afterward. The script expects an empty disposable database.

### Local P03 results on 2026-12-19

The isolated Windows verification copy passed the clean lockfile install, lint, type checking, 99 Vitest tests, catalog documentation check, production build, Chromium installation and 20 Playwright tests. The six existing production page checks returned the expected HTTP statuses. The workload endpoint returned HTTP 200 and engine schema version 2 with a conditional estimate. The unconfigured intake endpoint returned HTTP 503 with manual fallback. The production prompt and emitted schema matched PROMPTS.md. PostgreSQL 18 admitted one of eight simultaneous attempts near the cap and rejected the other seven. Git whitespace checks passed. Live Groq and hosted Supabase verification require authorized configuration.

## P04 live results verification

- `tests/unit/results.test.ts` checks receipt validation, stable IDs, storage versions, exact decimal presentation, conversion thresholds, routing, evidence and independently expected P02 costs.
- `tests/browser/intake.spec.ts` exercises manual and reviewed extraction flows through live results, including fallback after AI failure.
- `tests/browser/results.spec.ts` covers actual server-backed analyses, partial totals, zero versus unknown savings, conversion states, pricing evidence, reconciliation, routing, recalculation, reload, storage failures and example isolation. The responsive checks cover 360, 390, 768 and 1440 pixels. Fixed financial reference workloads are submitted through the production endpoint.
- Set `TOKENWISE_P04_SCREENSHOTS` to the screenshot output directory and run the results spec to capture the live desktop and mobile states. Normal test runs leave screenshots unchanged.

### P04 local verification on 2026-12-19

The clean lockfile installation, lint, type check, catalog documentation check, production build, Chromium installation, 120 Vitest tests and 30 Playwright tests passed in the isolated Windows checkout. The browser run used the repository's two-worker CI setting after timeouts in four-worker Windows runs. Existing page smoke checks returned the expected statuses, including the unknown report's HTTP 404. The workload API returned HTTP 422 for invalid input and HTTP 200 with schema version 2 for a valid conditional estimate. With authorized AI credentials absent, intake returned its expected HTTP 503 and the manual browser journey passed. The desktop and mobile screenshots were inspected. Live Groq and hosted Supabase verification remains blocked by unavailable authorized configuration.

## P05 report verification

Run `npm ci`, `npm run lint`, `npm run type-check`, `npm test`, `node --experimental-strip-types scripts/catalog-docs.mjs --check`, `npm run build`, and `npx playwright install chromium`. Run `npm run test:browser` against that production build. The report browser spec is gated by the isolated report harness. Run `npm run test:reports:db -- --browser` with Docker to exercise real PostgreSQL and PostgREST RPCs plus production Chromium flows with synthetic inputs and no paid credentials. `npm run test:reports:db` runs the database suite alone. For P03, run `node scripts/test-intake-ledger.mjs` with `TOKENWISE_TEST_PG_CONTAINER` naming a fresh disposable PostgreSQL container.

Hosted acceptance requires authorized Supabase writes, Groq extraction with ledger settlement, a Resend test to an approved recipient, a clean-session public read, and validation of the social image on the canonical host.

## P06 release regressions

Run `npm test` for unit regressions, `npm run test:browser` after a production build for ordinary Chrome tests, and `npm run test:reports:db -- --browser` for Docker-backed migration, permission, historical report, replay and outbound quota coverage plus browser recovery. Browser recovery intentionally discards a committed HTTP response and verifies the next session load retrieves the same public URL. Email requests are unconfigured in these journeys. The independent intake regression runs in CI against its own fresh PostgreSQL instance using `TOKENWISE_TEST_PG_CONTAINER`. Hosted-provider acceptance and Lighthouse measurement are tracked in the release runbook.

| Suite files | Coverage and dependencies |
| --- | --- |
| `tests/unit/engine/analyze.test.ts`, `baseline.test.ts`, `production.test.ts` | Exact decimal arithmetic, analysis, pricing, scenario eligibility and reconciliation. Synthetic fixtures and frozen catalog. |
| `tests/unit/catalog.test.ts` | Catalog schemas, provider coverage and documented rates. Local catalog data. |
| `tests/unit/intake.test.ts` | Structured validation, limits, provider/ledger errors and fallback. Mocks and synthetic records. |
| `tests/unit/results.test.ts` | Reviewed result presentation, thresholds, waterfalls and separate Meterline calculations. Synthetic data. |
| `tests/unit/reports.test.ts` | Versioned report projection, privacy, priced-subset communication, provider reply classification. Mocked provider. |
| `tests/browser/catalog.spec.ts`, `foundation.spec.ts` | Catalog navigation, example, layout, keyboard and error routes. Production Next.js build and Chromium. |
| `tests/browser/intake.spec.ts`, `results.spec.ts` | Editable workloads, mocked intake, authoritative analysis and financial states. Chromium. |
| `tests/browser/reports.spec.ts` | Review and save, private consent, response loss/reload recovery, clipboard and dynamic metadata. Real disposable PostgreSQL and PostgREST with Chromium. |
| `scripts/test-intake-ledger.mjs`, `scripts/test-reports-db.mjs` | Concurrent budgets, permissions, transactional writes, replay and delivery bounds. Real disposable PostgreSQL. |
| `tests/unit/workload.test.ts`, `tests/unit/example.test.ts` | Workload validation and static example integrity. Synthetic or illustrative data. |

## P07A pricing and compatibility coverage

Run `npm test` for 135 Vitest regressions, including the independent Sol input boundary, a frozen replacement/cache/batch calculation, and extraction reserve coverage against the catalog's standard Groq rates. Existing synthetic routing and Meterline tests are independent of live prices. Browser fixtures read the active catalog version. Use `npm run test:reports:db -- --browser` and the isolated `node scripts/test-intake-ledger.mjs` procedure for real disposable database verification. Public production reads, historical hosted evidence, and local tests are recorded separately in [production verification](docs/PRODUCTION_VERIFICATION.md).

## P07B performance and accessibility verification

`tests/browser/landing-stability.spec.ts` delays font delivery at 320, 360 and 412 px and checks header and hero geometry before and after loading. It also checks the resolved site icon and keyboard operation of the privacy FAQ. Ordinary responsive checks cover 320, 360, 390, 768, 1024, 1440 and 1920 px. The report harness continues to use disposable PostgreSQL. Hosted mobile Lighthouse measurements are run separately from ordinary CI. See the [performance audit](docs/P07B_PERFORMANCE_AUDIT.md) for environment, measurements and limitations.


## December 22 release run

135 unit tests, 36 ordinary browser tests, three database browser tests and both disposable PostgreSQL suites passed. See [production verification](docs/PRODUCTION_VERIFICATION.md) for hosted checks and the dependency audit.
