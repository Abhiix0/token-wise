# TokenWise production verification

## December 23 release verification

On the canonical site, signed-out Chromium at 390 px returned HTTP 200 for the landing page, optimizer, empty results, illustrative results, example report and approved advanced report. Each fit the viewport. A visitor could follow the landing CTA, enter a synthetic manual workload and reach a conditional live estimate. The historical report still showed $49,589.76 annual provider savings. Its dynamic PNG measured 1200 × 630. A well-formed unknown ID returned HTTP 404. Groq, email and persistent report or lead creation were outside this smoke run.

Mobile Lighthouse CLI 13.9.1 measured the canonical landing page through Playwright Chromium. The initial standalone launch hit a Chrome interstitial and produced no score. The following completed runs used the default mobile simulation. The median met the assessment thresholds, with one below-threshold Performance result. These are local CLI measurements of production. The Google-hosted results are dated separately below.

| Start (UTC) | Performance | Accessibility | Best Practices | CLS | Total blocking time |
| --- | ---: | ---: | ---: | ---: | ---: |
| 04:23:24 | 75 | 100 | 100 | 0 | 753 ms |
| 04:23:51 | 89 | 100 | 100 | 0 | 456 ms |
| 04:24:11 | 89 | 100 | 100 | 0 | 439 ms |

Locked installation, lint, type-check, 135 unit tests, catalog document consistency, production build and Chromium installation passed. All 36 ordinary browser tests passed. All three database-backed browser scenarios passed in the separate report suite. Disposable PostgreSQL and PostgREST verified report privacy, consent, replay, recovery, historical compatibility and email controls. A fresh PostgreSQL instance passed the intake ledger suite, including concurrent admission against the $4 UTC daily ceiling. The production dependency audit returned zero advisories.

The release audit checked 159 tracked files and 15 built client JavaScript files against five configured credential values and common key signatures, with zero matches. The populated environment file, dependency directory, build output, caches and test artifacts were ignored. The video remained outside the repository.

Canonical site: [TokenWise](https://token-wise-three.vercel.app/). Historical hosted evidence below used catalog `2026-12-19.3`. All workloads and report links here are approved synthetic examples. P07A does not repeat paid extraction, email delivery, or report writes.

## Historical production results

| Flow | Recorded result | Evidence and limits |
| --- | --- | --- |
| Manual coding workload | Claude Opus 5.5, 1M requests, 1,000 input and 100 output tokens, good-enough quality, no cache or batch. Estimated $6,000 current and $401 on Groq GPT-OSS 120B, $5,599 monthly and $67,188 annual savings, 93.32% reduction. | Previously observed synthetic conditional estimate. Workload-specific quality parity was not tested. |
| Paid AI intake and combined workload | Sonnet 5.5 support assistant, 40,000 requests and 1,200 input / 350 output tokens. The user requested no repeated prefix and no batch. Extraction left both percentages unresolved and the workflow required them to be resolved and reviewed before authoritative analysis. Combined estimate $6,236 → $519, saving $5,717/month or $68,604/year, approximately 91.68%. | Owner-provided historical evidence. Missing fields and review are expected safety behavior. Manual mode remained available. |
| Replacement, cache, batch | One million Opus requests with 1,000 input and 100 output, confirmed standard and homogeneous traffic, reasoning included, vision and structured output required. Sonnet replacement, 51.2% repeated input, 512 prefix tokens, 75% cache reads / 25% writes, five-minute retention and 40% batch traffic. Costs $6,000 → $3,000 → $2,334.40 → $1,867.52. Provider savings by step $3,000, $665.60 and $466.88 monthly. Annual $49,589.76. | Previously observed advanced report. |
| Fictional Meterline | 20% hypothetical discount on the full remaining $1,867.52 gives $373.504 additional monthly discount and $1,494.016 final spend. Combined annual savings $54,071.808 before rounding. | Illustrative commercial scenario kept separate from provider savings. |
| 75/25 mixed routing | 1,000 Opus coding requests, 1,000 input / 100 output, homogeneous standard pricing. $6.00 baseline and $5.25 mixed Opus/Sonnet option, saving $0.75/month or $9/year. Eligible full replacement was separately displayed. Frontier-only rejected Sonnet and retained the current model with savings unquantified in that run. | Arithmetic and eligibility checks. Real routing quality was outside the exercise. |

The owner supplied database evidence for five durable schema-v2 reports covering anonymous save, advanced assumptions, explicitly consented consultation and price-drop interest, and a report email request. The prior hotfix independently created one anonymous report and checked access in a fresh Chromium context. The hotfix smoke also observed cross-origin rejection (403), invalid input rejection (422), unknown report (404), canonical metadata and noindex. The historical observation included Open Graph and X metadata, a 1200 × 630 image and copy-link confirmation. Clipboard contents were not independently recorded for that historical run. [Anonymous synthetic report](https://token-wise-three.vercel.app/report/0cce67452660f39bf2c5a7c3b0ca087a8becf3afadc8900d) · [Advanced synthetic report](https://token-wise-three.vercel.app/report/7caeb9607e87f97822c80d8210ca6a2c1fd7d0317dce03c3)

The owner confirmed inbox receipt of one authorized Resend message from its onboarding domain. The save-report delivery had no marketing consent, reached accepted status in one attempt and contained a public link, conditional $67.19 annual estimate for that email's report and privacy disclosure. Delivery to arbitrary public recipients remains unverified. Resend requires a verified sending domain for recipients outside the account address. [Resend sender-domain FAQ](https://resend.com/docs/knowledge-base/403-error-resend-dev-domain)

The owner provided a hosted Groq ledger transaction with a $0.023020 reservation at 18:32:49.695294 UTC on December 19, 2026 and settlement of $0.000262 at 18:32:50.668158 UTC. The difference was $0.022758. The 0.973-second interval measures ledger timestamps. Provider billing and token usage have not been independently reconciled. The application ceiling is $4 per UTC day against the assignment's $5 maximum.

## Historical hosted mobile lab measurements

Owner-supplied PageSpeed Insights runs on December 20 around 07:26–07:27 UTC each recorded Performance 89, Accessibility 100, Best Practices 100 and SEO 100. All exceeded the assignment's first three thresholds of 85/90/90. First-run FCP and LCP were about 1.1s, TBT 0ms, Speed Index about 1.4s and CLS 0.231. These are lab results for the previously deployed build. Current field performance and accessibility certification were outside this check. CLS is a P07B investigation item.

[Run 1](https://pagespeed.web.dev/analysis/https-token-wise-three-vercel-app/ub83ibantwyxwgqu8spc2z?form_factor=mobile) · [Run 2](https://pagespeed.web.dev/analysis/https-token-wise-three-vercel-app/6g3lfzvgkbsrywltjwckg6?form_factor=mobile) · [Run 3](https://pagespeed.web.dev/analysis/https-token-wise-three-vercel-app/hsss87gh6kmp954unqlw7e?form_factor=mobile)

## Report availability hotfix

Commit `1f6f7c3e5b294174b3385343ef36e5bcd0c7e27a` normalized a trailing slash on the configured origin and shared the runtime readiness gate. The canonical site's anonymous save returned 200. The earlier exact GitHub Actions run passed 132 unit tests, 30 ordinary and 3 database-backed browser tests and both PostgreSQL suites. Vercel reported delivery for the commit. Private alias mapping was inaccessible. [CI](https://github.com/Abhiix0/token-wise/actions/runs/50593574467) · [Vercel](https://vercel.com/abhis-projects-5024a34b/token-wise/6b4vdRV6tX1uzDYB2fjBcr4mrCF4)

## P07A verification scope

The P07A smoke checks exercise public routes and existing synthetic reports only. The local engine regressions use deterministic computations, the Groq and email adapter tests use controlled responses, and the report and intake integration harnesses use disposable real PostgreSQL. A successful catalog deployment does not reprice existing reports. Post-deployment evidence follows below.

On December 20, 2026 IST before the catalog push, unauthenticated GETs returned 200 for the home, optimizer, results, illustrative results, example report, and both previously approved synthetic reports. Both saved reports identified catalog `2026-12-19.3` and carried noindex. The advanced report retained $49,589.76 annual provider savings. A well-formed unknown report returned 404. The approved historical public report's image was a 1200 × 630 PNG. These checks created no report, lead, email, or AI request.

After the P07A deployment on December 20 IST, Chromium observed catalog `2026-12-20.1` on the canonical results page. The home, optimizer, empty-session results, illustrative results, example report, and both approved historical reports returned 200. Both historical reports still displayed catalog `2026-12-19.3` and the advanced report still showed $49,589.76 in annual provider savings. A well-formed unknown ID returned 404 and the prior report image remained 1200 × 630.

One synthetic, non-persistent analysis accepted GPT-6.2 Sol at its 922,000-token input boundary. For 1,000 requests with 100 output tokens, it returned a $3,689.50 monthly published-rate baseline under the new catalog. No report, lead or email was created, and no paid AI extraction was called.

The verified release build was `53076dad0ce86c4fe7285bae4995972239ca7bea`. Its Vercel deployment succeeded. The canonical site independently exposed the new catalog; private alias metadata was unavailable. [Exact-commit CI](https://github.com/Abhiix0/token-wise/actions/runs/50602800485) · [Vercel deployment](https://vercel.com/abhis-projects-5024a34b/token-wise/DSTvHsLNWPva17JFejUSkT9HcakW)


## P07B canonical smoke

On December 21, 2026 IST, the initial P07B deployment served the landing, optimizer, illustrative results and example report. One non-persistent synthetic workload went through the manual optimizer and displayed recommendations. The corrected frontend deployment was then checked on the canonical hostname. The mobile home had no horizontal overflow at 390 px and the keyboard could open the revised privacy disclosure. Optimizer, empty results, the example report and the approved historical report returned 200. The historical report still showed $49,589.76 annual provider savings and its social image was a 1200 × 630 PNG. A well-formed unknown ID returned 404.

Vercel showed success for the corrected frontend commit, and the public stylesheet independently contained the new fallback definitions. Private alias-to-commit metadata was unavailable. No production report, lead, email, paid extraction or migration was triggered. All six corrected mobile Lighthouse runs recorded zero CLS and 100 for Accessibility and Best Practices. Performance was below the assignment minimum in both batches. [Performance audit](P07B_PERFORMANCE_AUDIT.md) · [Exact-commit CI](https://github.com/Abhiix0/token-wise/actions/runs/50733860584) · [Vercel deployment](https://vercel.com/abhis-projects-5024a34b/token-wise/Es33XsJY5kbXNXsYMPgyJ58yHx5w)

## December 22 release preparation

Three requests from the Windows release host to Google's PSI v5 API for the canonical HTTPS URL, mobile strategy, at 19:56:53, 19:56:55 and 19:56:56 IST received daily quota errors. Three separate Chromium PageSpeed UI requests at 14:30:42, 14:31:03 and 14:31:11 UTC reported inability to resolve the URL. No run produced a lab report or shareable result. Earlier sandbox requests at 19:53:54 IST failed before reaching Google. [Measurement entry point](https://pagespeed.web.dev/analysis?url=https%3A%2F%2Ftoken-wise-three.vercel.app%2F&form_factor=mobile)

Direct HTTPS requests returned 200 for home, optimizer, results, example results, example report, approved advanced report and its PNG. A well-formed unknown ID returned 404. Two initial probes used incorrect optimizer and image paths and returned 404. At 390 px Chromium opened the privacy FAQ with no horizontal overflow, completed manual analysis to a conditional live result, and found $49,589.76 on the historical report. Paid AI availability and live email delivery were not retested. Listing sending domains with the configured Resend credential returned HTTP 200 and zero domains. Provider invoice reconciliation remains open.

The local production build had 15 static JavaScript files. None contained the exact values of the five configured server credentials checked. The local .env is untracked. Production audit found zero dependency vulnerabilities. Lint, types, 135 unit tests, generated catalog documents, build, Chromium installation and 36 ordinary browser tests passed. Three database-backed cases are excluded from the ordinary browser suite. The initial database attempts were blocked by the stopped Docker engine and missing disposable container.

After starting Docker Desktop, disposable PostgreSQL and PostgREST passed report privacy, grants, rollback, replay, concurrent admission, email quotas, historical compatibility and recovery checks. All three database browser cases passed, including email-unavailable recovery. A separate fresh PostgreSQL container passed the intake ledger concurrency, UTC budget, prior-day holds, settlement, replay and role checks.


### Mobile Lighthouse on the submission release

Lighthouse CLI 13.9.1 on the Windows release host launched fresh headless Playwright Chromium sessions against the canonical HTTPS homepage using default mobile simulated throttling. These are December 22 deployed lab measurements. The independent Google service returned no result.

UTC start | Performance | Accessibility | Best Practices | SEO | CLS | TBT ms | CPU benchmark index
--- | ---: | ---: | ---: | ---: | ---: | ---: | ---:
2026-12-22T14:37:26.090Z | 92 | 100 | 100 | 100 | 0 | 314 | 1040.5
2026-12-22T14:37:44.171Z | 98 | 100 | 100 | 100 | 0 | 152 | 2227
2026-12-22T14:37:59.698Z | 100 | 100 | 100 | 100 | 0 | 38 | 2247

Median Performance was 98 with zero CLS and 152 ms TBT. Each run independently exceeded the three assessment thresholds. The variation across CPU benchmark indices limits comparisons with earlier CLI batches. No runtime change was required.

The report API caps save bodies at 67,584 bytes and recovery/email bodies at 1,024. The intake limit is 8,192 bytes. The report handler checks the configured canonical Origin. Trusted ingress supplies the client address for quotas. Email claims check global 10/minute and 100/UTC day, per-IP 2/minute and 8/day, and per-recipient 2/minute and 3/day. Service-role functions mediate access to private data. Public IDs use 24 random bytes. Session-held recovery credentials and private contact records stay separate from share URLs. The security checks cover the tested implementation and configured local build. Live database grant inspection and provider billing reconciliation remain unverified.
