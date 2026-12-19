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

Final assessment requires at least eight automated tests including five real engine cases (P02) and two LLM output-validation cases (P03). P01 catalog and workload tests do not satisfy those domain minimums. Lighthouse thresholds and deployment checks belong to P06.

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
