# Assessment compliance checklist

Source: inspected eight-page Credex Web Development Intern Assignment, Round 1, Meterline. Confirm the actual release-relative deadline before submitting.


## Current compliance matrix

The assignment was shared December 18, 2026. The deadline is December 24, 2026 at 11:59 PM IST.

| Requirement | Current status | Evidence or blocker |
| --- | --- | --- |
| Workload input and current catalog | Partial assessment coverage | Persistent manual drafts, validation and six provider families. Catalog `2026-12-20.1` has 18 models, 44 sources and 29 task classifications. DeepSeek direct and Groq lack a documented middle tier. |
| AI-assisted intake | Implemented and historically hosted-verified | Groq extraction, explicit review, manual fallback and a $4 UTC-day ledger ceiling. Provider invoice reconciliation remains outside the historical verification. |
| Deterministic cost engine | Implemented and tested | Current, optimized, and eligible standalone estimates use published rates and explicit assumptions. The fictional 20% Meterline scenario stays separate. |
| Results and conversion | Implemented and historically hosted-verified | Eligible alternatives, accessible text waterfall, honest partial and unknown states, and separately consented conversion actions. |
| Private lead storage and report email | Implemented with a sending limitation | Hosted persistence verified. One authorized Resend email reached its inbox using the onboarding sender. A verified sending domain is needed for arbitrary public recipients. |
| Shareable reports | Implemented and hosted-verified | Durable public URLs, historical snapshots, anonymous access, noindex, dynamic OG and X metadata, and unknown report 404. |
| Mobile Lighthouse | Historical threshold met | Earlier hosted lab runs scored 89/100/100 for Performance/Accessibility/Best Practices. The [P07B audit](docs/P07B_PERFORMANCE_AUDIT.md) records the comparable current measurements. |
| Root engineering and entrepreneurial files | Partial | Runbook, decisions, tests, pricing, tiers, prompt, landing copy, and draft GTM, economics and metrics are present. Final owner evidence remains pending. |
| Three genuine interviews, six-day log, five distinct Git dates | Partial | Both P07B interview records and actual hours are pending. Git work is documented on December 19, 20 and 21. |
| Retrospective and accessible demo | Pending | Final firsthand answers, self-ratings and public demo recording link are owner work. |
| Final form | Pending | Separate explicit owner approval is required. |

[Hosted evidence](docs/PRODUCTION_VERIFICATION.md) · [Catalog and original PDF audit](docs/P07A_CATALOG_AUDIT.md)

The phase records below retain the scope and statuses recorded at the time.

## Historical delivery roadmap

| Phase | Scope |
| --- | --- |
| P00 | Foundation and visual identity |
| P01 | Pricing intelligence and model catalog |
| P02 | Deterministic cost optimization engine |
| P03 | Workload configuration and AI intake |
| P04 | Results and recommendations integration |
| P05 | Persistence, email, public reports and security |
| P06 | Deployment, verification and submission |

## Historical functional requirements and submission artifacts

| Requirement | Phase | Status |
| --- | --- | --- |
| FR01 workload entry | P00/P01/P03 | Validated manual and extracted drafts, dependent selectors, reload persistence and explicit review are implemented. |
| FR02 AI extraction | P03 | Strict server extraction, provenance, manual fallback, timeouts and the atomic ledger are implemented. Live hosted validation requires authorized configuration. |
| FR03 deterministic engine | P01/P02/P04 | P04 presents the reconciled server-authoritative engine result with catalog evidence. The hypothetical Meterline discount remains separate. |
| FR04 results and conversion | P00/P04 | Live results, reconciliation, ranked comparisons, hypothetical Meterline and savings-based conversion states are implemented. P05 owns lead submission and report saving. |
| FR05 lead storage and email | P05 | Pending real lead storage and email, per-IP limits, input bounds and hard $5 daily LLM cap. |
| FR06 shareable reports | P00/P05 | Fixed example and unknown-report 404. Unique stored reports, sanitized public data and dynamic OG/X previews pending. |
| README.md | P00/P01/P06 | Quick start, decisions and foundation screenshots. Add release demo video and live URL. |
| ARCHITECTURE.md | P00/P01/P06 | Initial diagram, catalog and decisions. Update with implemented scaling, AI cost and latency controls. |
| BUILD_LOG.md | P00–P06 | Genuine draft entries in exact layout. Owner supplies and confirms actual dates, hours and reflections across six calendar days. |
| RETRO.md | P06 | Pending five genuine answers, 150–400 words each, including AI disclosure. |
| TESTS.md | P00–P06 | P03 adds extraction, browser and PostgreSQL concurrency coverage. Deployed checks remain in P06. |
| PRICING_SOURCES.md | P01/P06 | Versioned source register and rate bands implemented. Recheck lifecycle and pricing before submission. |
| MODEL_TIERS.md | P01/P06 | Evidence-backed task tiers documented. Unsupported evidence stays unknown. Recheck before submission. |
| PROMPTS.md | P03 | Production prompt, emitted schema, examples and implementation iterations recorded. |
| GTM.md | P06 | Pending 300–700 words. |
| UNIT_ECONOMICS.md | P06 | Pending 300–700 words with explicit assumptions and math. |
| CUSTOMER_CONVERSATIONS.md | P00–P06 | Three real 10–15 minute interviews required, 150–300 words each. Recruitment and interviews pending. |
| LANDING_COPY.md | P00/P01/P06 | Hero, CTA and FAQ documented. Social proof requirement pending. |
| METRICS.md | P06 | Pending 200–500 words with North Star, inputs, instrumentation and pivot threshold. |
| .github/workflows/ci.yml | P00/P06 | Workflow configured. Latest remote green check pending verification. |
| Deployed mobile Lighthouse | P06 | Pending. Performance ≥85, Accessibility ≥90, Best Practices ≥90. |
| Git history and submission | P00–P06 | Requires commits on at least five genuine calendar days in the six-day window, public repo, reachable deployment and one Google Form submission. |

The catalog uses published API availability and does not attest account or region access. See [Pricing sources](PRICING_SOURCES.md) for the specific tier exceptions and currency and feature rules.

## P02 acceptance details

The schema version 2 engine supports quick and refined estimates, models batch from the workload percentage, requires the existing model in mixed routing, separates a fictional Meterline overlay from provider savings, and reports incomplete savings explicitly. Published DeepSeek and Groq coverage has two qualifying models each. Production account access, quote-only pricing and ambiguous cache terms remain outside the verified calculation scope. P05 storage and email, and P06 deployment and submission remain pending.

## P03 acceptance details

Manual drafts support persistence, accessible validation and clearing. Optional Groq extraction is reviewed before use, with server-side catalog validation, durable rate limits and budget reservations. The checked-in migration is exercised against PostgreSQL. Live provider and hosted Supabase verification require authorized credentials and trusted ingress. `PROMPTS.md` records the production message and schema. P04 renders live results. P05 owns reports and lead/email flows, and P06 owns deployment and release evidence.

## P04 acceptance details

Real reviewed workloads now reach live results without email, login or AI configuration. The screen shows reconciled provider costs, qualified and partial estimates, catalog evidence, ranked alternatives, evaluated routing options and a separate fictional Meterline scenario. P05 will provide live conversion submissions, email and durable public reports. P06 retains deployment and final acceptance evidence.

## P05 owner acceptance

- Verify the anonymous, consultation, and price-drop flows in the isolated environment.
- Deploy both migrations and configure the canonical host, trusted ingress, and server-only credentials.
- Confirm hosted Groq reservation, settlement and billed usage with an authorized extraction.
- Send one authorized transactional message from the verified sender. Check receipt and open its report in a clean browser.
- Confirm the report and social preview on the canonical origin and approve the retention and deletion procedures.

## P06 acceptance

The [release runbook](docs/RELEASE.md) records the six-feature implementation and local verification matrix. Hosted tests and mobile Lighthouse require an authorized deployment. The original assessment PDF, release date, genuine interviews, daily hours, retrospective answers, and real demo link are pending owner evidence. The observed Git history contains one calendar date before P06. Confirm the assessment window before counting qualifying days. Submission requires separate owner approval.

## P07A verified against the original assessment

The [P07A audit matrix](docs/P07A_CATALOG_AUDIT.md) references the original PDF and distinguishes verified features from remaining gaps. The owner confirmed December 18, 2026 as the release date. The PDF's deadline formula gives December 24, 2026 at 11:59 PM IST. Six families are represented. DeepSeek direct and Groq still lack a documented middle tier. Owner interview notes, exact daily hours, retrospective, accessible demo and genuine multi-day work remain pending.
