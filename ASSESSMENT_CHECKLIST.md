# Assessment compliance checklist

Source: inspected eight-page Credex Web Development Intern Assignment, Round 1, Meterline. Confirm the actual release-relative deadline before submitting.

## Delivery roadmap

| Phase | Scope |
| --- | --- |
| P00 | Foundation and visual identity |
| P01 | Pricing intelligence and model catalog |
| P02 | Deterministic cost optimization engine |
| P03 | Workload configuration and AI intake |
| P04 | Results and recommendations integration |
| P05 | Persistence, email, public reports and security |
| P06 | Deployment, verification and submission |

## Functional requirements and submission artifacts

| Requirement | Phase | Status |
| --- | --- | --- |
| FR01 workload entry | P00/P01/P03 | Manual preview, verified dependent selectors and workload contracts implemented. Reload persistence and full review flow pending. |
| FR02 AI extraction | P03 | Pending. Structured validation, review, provenance, timeout, fallback and budget guard required. |
| FR03 deterministic engine | P01/P02 | Catalog has 18 entries across six provider categories. DeepSeek direct and Groq public production have two distinct tiers each. Calculation and reconciliation pending, including the separate hypothetical 20% committed-capacity discount. |
| FR04 results and conversion | P00/P04 | Example and empty states implemented. Live rankings, waterfall and high/low savings paths pending. |
| FR05 lead storage and email | P05 | Pending real lead storage and email, per-IP limits, input bounds and hard $5 daily LLM cap. |
| FR06 shareable reports | P00/P05 | Fixed example and unknown-report 404. Unique stored reports, sanitized public data and dynamic OG/X previews pending. |
| README.md | P00/P01/P06 | Quick start, decisions and foundation screenshots. Add release demo video and live URL. |
| ARCHITECTURE.md | P00/P01/P06 | Initial diagram, catalog and decisions. Update with implemented scaling, AI cost and latency controls. |
| BUILD_LOG.md | P00–P06 | Genuine draft entries in exact layout. Owner supplies and confirms actual dates, hours and reflections across six calendar days. |
| RETRO.md | P06 | Pending five genuine answers, 150–400 words each, including AI disclosure. |
| TESTS.md | P00–P06 | Foundation and catalog suites documented. Five engine tests in P02, two LLM-output tests in P03 and deployed checks in P06 pending. |
| PRICING_SOURCES.md | P01/P06 | Versioned source register and rate bands implemented. Recheck lifecycle and pricing before submission. |
| MODEL_TIERS.md | P01/P06 | Evidence-backed task tiers documented. Unsupported evidence stays unknown. Recheck before submission. |
| PROMPTS.md | P03 | Pending real prompts, schema and iteration history. |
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

The schema version 2 engine supports quick and refined estimates, models batch from the workload percentage, requires the existing model in mixed routing, separates a fictional Meterline overlay from provider savings, and reports incomplete savings explicitly. Published DeepSeek and Groq coverage has two qualifying models each. Production account access, quote-only pricing and ambiguous cache terms remain outside the verified calculation scope. P03 reviewed input and AI extraction, P04 live results, P05 storage and email, and P06 deployment and submission remain pending.
