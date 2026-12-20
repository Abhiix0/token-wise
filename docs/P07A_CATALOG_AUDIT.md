# P07A pricing and assessment audit

December 20, 2026 (IST). The original eight-page Web Development Intern Assignment PDF was reviewed from the owner's Downloads. The owner confirmed the December 18, 2026 release date. Its deadline formula gives December 24 at 11:59 PM IST.

## Baseline and acceptance matrix

| PDF requirement | Starting evidence | P07A result | Remaining owner action |
| --- | --- | --- | --- |
| Six current families, flagship/mid-tier/smallest in each (p. 2) | 18 active models in six families, with four mid-tier positions | PARTIAL. All six families are present. DeepSeek direct and Groq lack a qualifying distinct third choice | Review hosted provider alternatives before any migration |
| Official prices, dates and task-specific tier evidence (pp. 3, 6) | Generated price tables and 43 references | PASS for traceability. Current catalog adds one model-card source and records known unsupported or unverified terms | Recheck changes if submission moves outside the audited week |
| Deterministic levers, attribution, structured input review, backend and public reports (pp. 3–4) | Engine, hosted reports, user-reviewed intake and private consent | PASS for implementation and tested flows. Public arbitrary-recipient email is PARTIAL | Verify domain-based Resend delivery if enabling it for arbitrary users |
| Maximum $5/day per LLM key (p. 4) | $4 UTC ceiling, per-IP quota, conservative reserved rates | PASS for application controls and hosted settlement evidence. Provider reconciliation is NOT VERIFIED | Reconcile authorized provider usage or invoice if needed |
| Mobile Lighthouse 85/90/90 (p. 4) | Three historical mobile lab runs 89/100/100 | PASS for the historical deployed build. P07A build scores are NOT VERIFIED | Measure the intended submission deployment |
| Tests and green CI (p. 6) | P06 had 132 unit tests, 30 ordinary and 3 database browser tests | PASS in the baseline. P07A adds actual catalog and budget regressions | Confirm exact release CI before submission |
| Mandatory Markdown and accessible demo (pp. 5–7) | Root files present, pending personal and demo content | PARTIAL. Production, catalog and verification evidence documented | Finish demo, reflections and build log |
| Three genuine interviews (p. 7) | Interview guide, no first interview notes supplied | BLOCKED on genuine notes | Conduct and document all three |
| Six daily entries and five distinct Git dates (pp. 5, 7) | Work observed on December 19–20 | PARTIAL. Both dates are in the confirmed window | Enter actual hours and continue genuine work |

## Inventory and pricing findings

Generated [pricing inventory](../PRICING_SOURCES.md) covers all stable IDs, API IDs, availability, product tiers, limits, capabilities, rates, source dates and restrictions. [Task tiers](../MODEL_TIERS.md) records the source and limitations for each of 29 placements. Unclassified task fit remains unknown.

| Measure | Before | After |
| --- | ---: | ---: |
| Providers | 6 | 6 |
| Active models | 18 | 18 |
| Pricing and evidence sources | 43 | 44 |
| Evidence-backed task classifications | 29 | 29 |
| Providers with flagship / mid / small coverage | 6 / 4 / 6 | 6 / 4 / 6 |

- **OpenAI.** Astra, Sol, Terra and Luna. Standard and Batch short/long bands use the full request above 272,000 input tokens. OpenAI publishes Sol's separate 922,000 input cap alongside its 1,050,000 combined context and 128,000 max output. The new cap is enforced without changing rates. Tool, regional, background and promotional offerings remain outside the modeled rates. [Pricing](https://developers.openai.com/api/docs/pricing) · [Sol model card](https://developers.openai.com/api/docs/models/gpt-6.2-sol)
- **Anthropic.** Fable, Opus, Sonnet and Haiku. Verified direct API rates and 128K maximum output, 512-token minimum cacheable prefix, cache-write TTLs, half-price batch and Haiku's 100,000 input threshold. The Sonnet coding classification is scoped to published task evidence. [Pricing](https://platform.claude.com/docs/en/about-claude/pricing) · [Models](https://platform.claude.com/docs/en/models/overview) · [Caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching) · [Sonnet evidence](https://www.anthropic.com/claude-sonnet-5-5)
- **Gemini.** Carbon, Neon and 3.5 Flash-Lite. Standard and batch rates cover Developer API paid inference. Carbon and Neon have a unified 1,048,576-token limit and ordinary 65,536 max output. Flash-Lite publishes separate limits and explicit storage charges. Its cache-creation billing remains unverified for confirmed savings. Long decode and tool charges are separate. [Carbon](https://aistudio.google.com/docs/models/gemini-4-carbon) · [Neon](https://aistudio.google.com/docs/models/gemini-4-neon) · [Flash-Lite](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite)
- **Mistral.** Large 4, Small 4 and Ministral 3B. Global standard rates remain $0.70/$2.10, $0.15/$0.60 and $0.10/$0.10 per million input/output. Only Large 4 has a published cached-input rate in this group. Separate hosted output caps and cache/batch stacking were not established. Public price entries for preview 5 Flash or Nano do not establish GA. [Pricing](https://docs.mistral.ai/inference/pricing) · [Model lifecycle and listing](https://docs.mistral.ai/models) · [Batch](https://docs.mistral.ai/inference/batch-processing)
- **DeepSeek.** Direct API lists Pro and Flash. The Flash endpoint currently serves the 1214 revision. Older names route to that same underlying model. Peak scheduling and the Chinese public holiday exception remain material. JSON mode is documented, but independent strict schema support remains unknown in the catalog. Hosted third-party snapshots do not establish a third direct tier. [Direct pricing and model IDs](https://api-docs.deepseek.com/quick_start/pricing/) · [Flash release](https://api-docs.deepseek.com/news/news261214/)
- **Groq.** GPT-OSS 120B and 20B remain publicly priced production generative options. Enterprise Llama rates are quote-based. Preview and moderation entries are excluded. The general cache guide describes the discount as 50%, while display prices are rounded to two places and minimum prefix remains unverified. Batch gets no extra cached-token discount. The 20B extraction reserve remains conservative against uncached rates. Together advertises more priced serverless options and would require audited provider and draft compatibility before replacement. [Production models](https://console.groq.com/docs/models) · [Caching](https://console.groq.com/docs/prompt-caching) · [Batch](https://console.groq.com/docs/batch) · [Together catalog](https://docs.together.ai/docs/serverless/models)

The snapshot advances to `2026-12-20.1` because Sol's model metadata changes. Provider rates, stable IDs and classification assignments remain the same. Existing public reports render frozen data. Reanalyzing an old tab snapshot uses its editable workload draft and the new catalog. Review dates on older source records retain their existing dates where the full source claim was not reverified.
