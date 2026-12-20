# Pricing sources

## Verification method and calculation scope

The [December 20 P07A audit](docs/P07A_CATALOG_AUDIT.md) reviewed the official pricing sources across six provider families. This release adds Sol's independent input cap with model-specific evidence. The December 19 record below describes the earlier snapshot.

On December 19, 2026, the official documents were inspected for current model IDs, production status, paid standard text rates, cache and batch conditions, and token limits. Model pages were cross-checked against pricing tables and feature guides when relevant. Availability here reflects published API documentation. Account-specific access, billing invoices and live authenticated API calls were outside the verification.

All catalog prices preserve the source decimal precision. Where a provider documents a percentage instead of a separate rate table, the catalog records the exact decimal result of that source-backed factor, limited to the named service. This applies to Mistral and Groq batch rates and to Anthropic batch cache modifiers. The Groq model cards display cached input at two decimal places. Confirm effective billing precision and model-specific cache minimums before using those rates for a savings estimate.

A request-level input distribution is needed for OpenAI and Claude Haiku length bands. Monthly averages alone cannot determine the band allocation. DeepSeek requires peak and off-peak usage and the provider's holiday calendar. P02 offers a labeled homogeneous approximation for length bands and separate all-unallocated-peak and all-unallocated-off-peak quotes for scheduled rates. Gemini Flash-Lite explicit cache modeling needs storage lifetime and volume. Other cache rates still require actual eligibility and a defensible hit/write assumption. Undocumented cache and batch compatibility blocks stacking.

Scope is standard text inference and the explicitly cataloged processing variations. Regional premiums, priority or flex pricing, trial credits, taxes, contractual discounts, tool usage and non-text service charges are excluded. Reasoning tokens may be billed as output even when the user never sees them. Catalog entries flag the documented behavior and leave unverified limits or billing rules unknown. Meterline's assumed 20% discount belongs to a separate hypothetical scenario in P02.

## Coverage decisions

P02 rechecked the pricing and model documentation on 2026-12-19. Snapshot `2026-12-19.3` adds exact-model task evidence and retains the cataloged rates and flags Groq's displayed cache prices as rounded for engine eligibility. The two-decimal model card rates and the generic 50% rule do not specify the same precision. Gemini Flash-Lite publishes storage prices, but the Developer API documents inspected did not establish the cache-creation billing rule sufficiently for inclusion in confirmed savings. Neither limitation affects standard text inference pricing. [Groq cached-input guidance](https://console.groq.com/docs/prompt-caching) · [Gemini Flash-Lite rates](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite)

DeepSeek documents two distinct available direct API models. The retired flash aliases point to the same replacement endpoint and are excluded. Groq publishes prices for two generally available production generative text models. Enterprise-only Llama rates are quote-based, and candidate preview endpoints and safety classifiers are outside this catalog. Together AI was assessed as an alternative. It publishes a broader model lineup, but Groq remains the chosen hosted provider and preserves two verified production choices. A hosted replacement would add another set of pricing and feature rules without creating a third direct DeepSeek model. [DeepSeek model documentation](https://api-docs.deepseek.com/quick_start/pricing/) · [Groq supported models](https://console.groq.com/docs/models) · [Together serverless catalog, inspected 2026-12-19](https://docs.together.ai/docs/serverless/models)

Mistral's current preview-only 5 Flash and Nano endpoints and deprecated Medium 3.5 were excluded. Mistral Small 4 covers the balanced slot between Large 4 and the compact Ministral 3B. [Mistral lineup and lifecycle](https://docs.mistral.ai/models)

<!-- Generated from validated catalog data -->

Catalog **2026-12-20.1**. All token prices below use **USD per million tokens**, except where storage explicitly uses million token-hours.

## OpenAI

### GPT-6.3 Astra

Catalog ID `openai.gpt-6.3-astra` · API ID `gpt-6.3-astra` · Developer OpenAI · active · Product tier flagship · Checked 2026-12-19

Token limits — context 1,050,000 (combined), input 922,000, output 128,000. Vision supported, tools supported, structured output supported. Reasoning billing: output-tokens. Text-generation scope. Limits refer to documented default inference.

Rates apply to the whole request according to total input tokens, including cache reads. Request-level input lengths are required.

- input ≤ 272,000 tokens — Standard input $8 / output $40. cached input $0.40, 30-minute write $10, 720-minute write $20. batch input $4 / output $20, cached input $0.20, 30-minute write $5, 720-minute write $10.

- input > 272,000 tokens — Standard input $16 / output $60. cached input $0.80, 30-minute write $20, 720-minute write $40. batch input $8 / output $30, cached input $0.40, 30-minute write $10, 720-minute write $20.

Price sources — [openai-pricing](https://developers.openai.com/api/docs/pricing). Limits and capabilities — [openai-models](https://developers.openai.com/api/docs/models), [openai-reasoning](https://developers.openai.com/api/docs/guides/reasoning), [openai-astra](https://developers.openai.com/api/docs/models/gpt-6.3-astra).

Cache — Minimum 1,024 tokens. 30-minute default and 12-hour minimum in Responses API. Exact prefix, subject to breakpoint and endpoint rules. Write prices replace ordinary input rates. [openai-pricing](https://developers.openai.com/api/docs/pricing), [openai-caching](https://developers.openai.com/api/docs/guides/prompt-caching).

Batch — 24-hour window. Cache compatibility supported. Use the published batch-specific input, output, and cache rates. Batch jobs can expire. [openai-pricing](https://developers.openai.com/api/docs/pricing), [openai-batch](https://developers.openai.com/api/docs/guides/batch).

Fast, Ultrafast, Flex, background processing, regional premiums, tools and image/audio generation are outside this snapshot.

### GPT-6.2 Sol

Catalog ID `openai.gpt-6.2-sol` · API ID `gpt-6.2-sol` · Developer OpenAI · active · Product tier balanced · Checked 2026-12-20

Token limits — context 1,050,000 (combined), input 922,000, output 128,000. Vision supported, tools supported, structured output supported. Reasoning billing: output-tokens. Text-generation scope. Limits refer to documented default inference.

Rates apply to the whole request according to total input tokens, including cache reads. Request-level input lengths are required.

- input ≤ 272,000 tokens — Standard input $2 / output $10. cached input $0.10, 30-minute write $2.50, 720-minute write $5. batch input $1 / output $5, cached input $0.05, 30-minute write $1.25, 720-minute write $2.50.

- input > 272,000 tokens — Standard input $4 / output $15. cached input $0.20, 30-minute write $5, 720-minute write $10. batch input $2 / output $7.50, cached input $0.10, 30-minute write $2.50, 720-minute write $5.

Price sources — [openai-pricing](https://developers.openai.com/api/docs/pricing). Limits and capabilities — [openai-models](https://developers.openai.com/api/docs/models), [openai-reasoning](https://developers.openai.com/api/docs/guides/reasoning), [openai-sol](https://developers.openai.com/api/docs/models/gpt-6.2-sol).

Cache — Minimum 1,024 tokens. 30-minute default and 12-hour minimum in Responses API. Exact prefix, subject to breakpoint and endpoint rules. Write prices replace ordinary input rates. [openai-pricing](https://developers.openai.com/api/docs/pricing), [openai-caching](https://developers.openai.com/api/docs/guides/prompt-caching).

Batch — 24-hour window. Cache compatibility supported. Use the published batch-specific input, output, and cache rates. Batch jobs can expire. [openai-pricing](https://developers.openai.com/api/docs/pricing), [openai-batch](https://developers.openai.com/api/docs/guides/batch).

Fast, Ultrafast, Flex, background processing, regional premiums, tools and image/audio generation are outside this snapshot.

### GPT-6.1 Terra

Catalog ID `openai.gpt-6.1-terra` · API ID `gpt-6.1-terra` · Developer OpenAI · active · Product tier additional · Checked 2026-12-19

Token limits — context 1,050,000 (combined), input unverified, output 128,000. Vision supported, tools supported, structured output supported. Reasoning billing: output-tokens. Text-generation scope. Limits refer to documented default inference.

Rates apply to the whole request according to total input tokens, including cache reads. Request-level input lengths are required.

- input ≤ 272,000 tokens — Standard input $1 / output $5. cached input $0.05, 30-minute write $1.25, 720-minute write $2.50. batch input $0.50 / output $2.50, cached input $0.025, 30-minute write $0.625, 720-minute write $1.25.

- input > 272,000 tokens — Standard input $2 / output $7.50. cached input $0.10, 30-minute write $2.50, 720-minute write $5. batch input $1 / output $3.75, cached input $0.05, 30-minute write $1.25, 720-minute write $2.50.

Price sources — [openai-pricing](https://developers.openai.com/api/docs/pricing). Limits and capabilities — [openai-models](https://developers.openai.com/api/docs/models), [openai-reasoning](https://developers.openai.com/api/docs/guides/reasoning).

Cache — Minimum 1,024 tokens. 30-minute default and 12-hour minimum in Responses API. Exact prefix, subject to breakpoint and endpoint rules. Write prices replace ordinary input rates. [openai-pricing](https://developers.openai.com/api/docs/pricing), [openai-caching](https://developers.openai.com/api/docs/guides/prompt-caching).

Batch — 24-hour window. Cache compatibility supported. Use the published batch-specific input, output, and cache rates. Batch jobs can expire. [openai-pricing](https://developers.openai.com/api/docs/pricing), [openai-batch](https://developers.openai.com/api/docs/guides/batch).

Fast, Ultrafast, Flex, background processing, regional premiums, tools and image/audio generation are outside this snapshot.

### GPT-6 Luna

Catalog ID `openai.gpt-6-luna` · API ID `gpt-6-luna` · Developer OpenAI · active · Product tier economical · Checked 2026-12-19

Token limits — context 1,050,000 (combined), input unverified, output 128,000. Vision supported, tools supported, structured output supported. Reasoning billing: output-tokens. Text-generation scope. Limits refer to documented default inference.

Rates apply to the whole request according to total input tokens, including cache reads. Request-level input lengths are required.

- input ≤ 272,000 tokens — Standard input $0.10 / output $0.50. cached input $0.01, 30-minute write $0.125, 720-minute write $0.25. batch input $0.05 / output $0.25, cached input $0.005, 30-minute write $0.0625, 720-minute write $0.125.

- input > 272,000 tokens — Standard input $0.20 / output $0.75. cached input $0.02, 30-minute write $0.25, 720-minute write $0.50. batch input $0.10 / output $0.375, cached input $0.01, 30-minute write $0.125, 720-minute write $0.25.

Price sources — [openai-pricing](https://developers.openai.com/api/docs/pricing). Limits and capabilities — [openai-models](https://developers.openai.com/api/docs/models), [openai-reasoning](https://developers.openai.com/api/docs/guides/reasoning).

Cache — Minimum 1,024 tokens. 30-minute default and 12-hour minimum in Responses API. Exact prefix, subject to breakpoint and endpoint rules. Write prices replace ordinary input rates. [openai-pricing](https://developers.openai.com/api/docs/pricing), [openai-caching](https://developers.openai.com/api/docs/guides/prompt-caching).

Batch — 24-hour window. Cache compatibility supported. Use the published batch-specific input, output, and cache rates. Batch jobs can expire. [openai-pricing](https://developers.openai.com/api/docs/pricing), [openai-batch](https://developers.openai.com/api/docs/guides/batch).

Fast, Ultrafast, Flex, background processing, regional premiums, tools and image/audio generation are outside this snapshot.

## Anthropic

### Claude Fable 5.2

Catalog ID `anthropic.claude-fable-5-2` · API ID `claude-fable-5-2` · Developer Anthropic · active · Product tier flagship · Checked 2026-12-19

Token limits — context 1,000,000 (combined), input unverified, output 128,000. Vision supported, tools supported, structured output supported. Reasoning billing: output-tokens. Text-generation scope. Limits refer to documented default inference.

Direct Claude API text tokens at standard processing speed.

- standard — Standard input $8 / output $40. cached input $0.20, 5-minute write $10, 60-minute write $16. batch input $4 / output $20, cached input $0.10, 5-minute write $5, 60-minute write $8.

Price sources — [anthropic-pricing](https://platform.claude.com/docs/en/about-claude/pricing). Limits and capabilities — [anthropic-models](https://platform.claude.com/docs/en/models/overview), [anthropic-thinking](https://platform.claude.com/docs/en/about-claude/models/extended-thinking-models).

Cache — Minimum 512 tokens. Five minutes by default or one hour when requested. Matching content through cache breakpoint required. TTL order matters when mixed. [anthropic-caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching), [anthropic-pricing](https://platform.claude.com/docs/en/about-claude/pricing).

Batch — 24-hour window. Cache compatibility supported. Batch cache rates are the direct API read and write rates multiplied by the documented 0.5 batch factor. Cache hits depend on timing. [anthropic-batch](https://platform.claude.com/docs/en/build-with-claude/batch-processing), [anthropic-pricing](https://platform.claude.com/docs/en/about-claude/pricing), [anthropic-caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching).

Tool use, data residency, fast mode, and beta extended batch output are excluded.

### Claude Opus 5.5

Catalog ID `anthropic.claude-opus-5-5` · API ID `claude-opus-5-5` · Developer Anthropic · active · Product tier additional · Checked 2026-12-19

Token limits — context 1,000,000 (combined), input unverified, output 128,000. Vision supported, tools supported, structured output supported. Reasoning billing: output-tokens. Text-generation scope. Limits refer to documented default inference.

Direct Claude API text tokens at standard processing speed.

- standard — Standard input $4 / output $20. cached input $0.20, 5-minute write $5, 60-minute write $8. batch input $2 / output $10, cached input $0.10, 5-minute write $2.50, 60-minute write $4.

Price sources — [anthropic-pricing](https://platform.claude.com/docs/en/about-claude/pricing). Limits and capabilities — [anthropic-models](https://platform.claude.com/docs/en/models/overview), [anthropic-thinking](https://platform.claude.com/docs/en/about-claude/models/extended-thinking-models).

Cache — Minimum 512 tokens. Five minutes by default or one hour when requested. Matching content through cache breakpoint required. TTL order matters when mixed. [anthropic-caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching), [anthropic-pricing](https://platform.claude.com/docs/en/about-claude/pricing).

Batch — 24-hour window. Cache compatibility supported. Batch cache rates are the direct API read and write rates multiplied by the documented 0.5 batch factor. Cache hits depend on timing. [anthropic-batch](https://platform.claude.com/docs/en/build-with-claude/batch-processing), [anthropic-pricing](https://platform.claude.com/docs/en/about-claude/pricing), [anthropic-caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching).

Tool use, data residency, fast mode, and beta extended batch output are excluded.

### Claude Sonnet 5.5

Catalog ID `anthropic.claude-sonnet-5-5` · API ID `claude-sonnet-5-5` · Developer Anthropic · active · Product tier balanced · Checked 2026-12-19

Token limits — context 1,000,000 (combined), input unverified, output 128,000. Vision supported, tools supported, structured output supported. Reasoning billing: output-tokens. Text-generation scope. Limits refer to documented default inference.

Direct Claude API text tokens at standard processing speed.

- standard — Standard input $2 / output $10. cached input $0.10, 5-minute write $2.50, 60-minute write $4. batch input $1 / output $5, cached input $0.05, 5-minute write $1.25, 60-minute write $2.

Price sources — [anthropic-pricing](https://platform.claude.com/docs/en/about-claude/pricing). Limits and capabilities — [anthropic-models](https://platform.claude.com/docs/en/models/overview), [anthropic-thinking](https://platform.claude.com/docs/en/about-claude/models/extended-thinking-models).

Cache — Minimum 512 tokens. Five minutes by default or one hour when requested. Matching content through cache breakpoint required. TTL order matters when mixed. [anthropic-caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching), [anthropic-pricing](https://platform.claude.com/docs/en/about-claude/pricing).

Batch — 24-hour window. Cache compatibility supported. Batch cache rates are the direct API read and write rates multiplied by the documented 0.5 batch factor. Cache hits depend on timing. [anthropic-batch](https://platform.claude.com/docs/en/build-with-claude/batch-processing), [anthropic-pricing](https://platform.claude.com/docs/en/about-claude/pricing), [anthropic-caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching).

Tool use, data residency, fast mode, and beta extended batch output are excluded.

### Claude Haiku 5.5

Catalog ID `anthropic.claude-haiku-5-5` · API ID `claude-haiku-5-5` · Developer Anthropic · active · Product tier economical · Checked 2026-12-19

Token limits — context 1,000,000 (combined), input unverified, output 128,000. Vision supported, tools supported, structured output supported. Reasoning billing: output-tokens. Text-generation scope. Limits refer to documented default inference.

All input tokens, including cache reads and writes, determine the whole-request band at 100,000 tokens. Request-level lengths are required.

- input ≤ 100,000 tokens — Standard input $0.10 / output $0.50. cached input $0.01, 5-minute write $0.125, 60-minute write $0.20. batch input $0.05 / output $0.25, cached input $0.005, 5-minute write $0.0625, 60-minute write $0.10.

- input > 100,000 tokens — Standard input $0.50 / output $2.50. cached input $0.05, 5-minute write $0.625, 60-minute write $1. batch input $0.25 / output $1.25, cached input $0.025, 5-minute write $0.3125, 60-minute write $0.50.

Price sources — [anthropic-pricing](https://platform.claude.com/docs/en/about-claude/pricing). Limits and capabilities — [anthropic-models](https://platform.claude.com/docs/en/models/overview), [anthropic-thinking](https://platform.claude.com/docs/en/about-claude/models/extended-thinking-models).

Cache — Minimum 512 tokens. Five minutes by default or one hour when requested. Matching content through cache breakpoint required. TTL order matters when mixed. [anthropic-caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching), [anthropic-pricing](https://platform.claude.com/docs/en/about-claude/pricing).

Batch — 24-hour window. Cache compatibility supported. Batch cache rates are the direct API read and write rates multiplied by the documented 0.5 batch factor. Cache hits depend on timing. [anthropic-batch](https://platform.claude.com/docs/en/build-with-claude/batch-processing), [anthropic-pricing](https://platform.claude.com/docs/en/about-claude/pricing), [anthropic-caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching).

Tool use, data residency, fast mode, and beta extended batch output are excluded.

## Google Gemini

### Gemini Carbon

Catalog ID `google.gemini-4-carbon` · API ID `gemini-4-carbon` · Developer Google DeepMind · active · Product tier flagship · Checked 2026-12-19

Token limits — context 1,048,576 (combined), input unverified, output 65,536. Vision supported, tools supported, structured output supported. Reasoning billing: output-tokens. Text-generation scope. Limits refer to documented default inference.

Gemini Developer API paid tier. Default text inference; output price includes thinking tokens.

- standard — Standard input $4 / output $20. cached input $0.20. batch input $2 / output $10, cached input $0.10.

Price sources — [google-carbon](https://aistudio.google.com/docs/models/gemini-4-carbon). Limits and capabilities — [google-carbon](https://aistudio.google.com/docs/models/gemini-4-carbon), [google-selection](https://aistudio.google.com/docs/choosing-a-model).

Cache — Minimum 4,096 tokens. Implicit, best effort up to 24 hours; no retention guarantee. Identical reusable prefix. No explicit caching on this model. [google-carbon](https://aistudio.google.com/docs/models/gemini-4-carbon), [google-caching](https://aistudio.google.com/docs/caching).

Batch — 24-hour window. Cache compatibility supported. Separate batch cache rates apply to actual hits. Batch turnaround is a target. [google-carbon](https://aistudio.google.com/docs/models/gemini-4-carbon), [google-batch](https://aistudio.google.com/docs/batch-api).

Grounding, tools, free tier, flex, priority, Vertex AI, and long decode are excluded.

Google announces a Gemini 4 cache-write and lifetime change for 2027-01-12. This snapshot uses rates in effect on its verification date.

### Gemini Neon

Catalog ID `google.gemini-4-neon` · API ID `gemini-4-neon` · Developer Google DeepMind · active · Product tier balanced · Checked 2026-12-19

Token limits — context 1,048,576 (combined), input unverified, output 65,536. Vision supported, tools supported, structured output supported. Reasoning billing: output-tokens. Text-generation scope. Limits refer to documented default inference.

Gemini Developer API paid tier. Default text inference; output price includes thinking tokens.

- standard — Standard input $3 / output $15. cached input $0.15. batch input $1.50 / output $7.50, cached input $0.075.

Price sources — [google-neon](https://aistudio.google.com/docs/models/gemini-4-neon). Limits and capabilities — [google-neon](https://aistudio.google.com/docs/models/gemini-4-neon), [google-selection](https://aistudio.google.com/docs/choosing-a-model).

Cache — Minimum 4,096 tokens. Implicit, best effort up to 24 hours; no retention guarantee. Identical reusable prefix. No explicit caching on this model. [google-neon](https://aistudio.google.com/docs/models/gemini-4-neon), [google-caching](https://aistudio.google.com/docs/caching).

Batch — 24-hour window. Cache compatibility supported. Separate batch cache rates apply to actual hits. Batch turnaround is a target. [google-neon](https://aistudio.google.com/docs/models/gemini-4-neon), [google-batch](https://aistudio.google.com/docs/batch-api).

Grounding, tools, free tier, flex, priority, Vertex AI, and long decode are excluded.

Google announces a Gemini 4 cache-write and lifetime change for 2027-01-12. This snapshot uses rates in effect on its verification date.

### Gemini 3.5 Flash-Lite

Catalog ID `google.gemini-3.5-flash-lite` · API ID `gemini-3.5-flash-lite` · Developer Google DeepMind · active · Product tier economical · Checked 2026-12-19

Token limits — context unverified (separate), input 1,048,576, output 65,536. Vision supported, tools supported, structured output supported. Reasoning billing: output-tokens. Text-generation scope. Limits refer to documented default inference.

Gemini Developer API paid tier. Default text inference; output price includes thinking tokens.

- standard — Standard input $0.30 / output $2.50. cached input $0.03, storage $1.00 per million token-hours. batch input $0.15 / output $1.25, cached input $0.015, storage $1.00 per million token-hours.

Price sources — [google-flash-lite](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite). Limits and capabilities — [google-flash-lite](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite), [google-selection](https://aistudio.google.com/docs/choosing-a-model).

Cache — Exact minimum unverified. Explicit cache TTL is configurable; implicit hits are opportunistic. Explicit storage is charged per million token-hours. A cache read schedule alone cannot price explicit storage. [google-flash-lite](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite), [google-caching](https://aistudio.google.com/docs/caching).

Batch — 24-hour window. Cache compatibility supported. Separate batch cache rates apply to actual hits. Batch turnaround is a target. [google-flash-lite](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite), [google-batch](https://aistudio.google.com/docs/batch-api).

Grounding, tools, free tier, flex, priority, Vertex AI, and long decode are excluded.

## Mistral

### Mistral Large 4

Catalog ID `mistral.mistral-large-4-0` · API ID `mistral-large-4-0` · Developer Mistral AI · active · Product tier flagship · Checked 2026-12-19

Token limits — context 1,000,000 (combined), input unverified, output unverified. Vision supported, tools supported, structured output supported. Reasoning billing: unknown. Text-generation scope. Limits refer to documented default inference.

Global USD text inference. Batch text rates use the documented 50% factor.

- standard — Standard input $0.70 / output $2.10. cached input $0.07. batch input $0.35 / output $1.05.

Price sources — [mistral-pricing](https://docs.mistral.ai/inference/pricing), [mistral-batch](https://docs.mistral.ai/inference/batch-processing). Limits and capabilities — [mistral-large](https://docs.mistral.ai/models/mistral-large-4-0).

Cache — Exact minimum unverified. No documented retention guarantee in the inspected guide. Match a reusable prefix and supply a stable routing key. No write surcharge is listed. [mistral-pricing](https://docs.mistral.ai/inference/pricing), [mistral-caching](https://docs.mistral.ai/inference/conversations/advanced/prompt-caching).

Batch — 24-hour window. Cache compatibility unknown. 24 hours is the default timeout. No combined cache discount is assumed. [mistral-large](https://docs.mistral.ai/models/mistral-large-4-0), [mistral-batch](https://docs.mistral.ai/inference/batch-processing), [mistral-batch-api](https://docs.mistral.ai/api/endpoint/batch).

Regional premiums, non-text inference and reasoning-token detail are excluded.

### Mistral Small 4

Catalog ID `mistral.mistral-small-4-0-26-03` · API ID `mistral-small-4-0-26-03` · Developer Mistral AI · active · Product tier balanced · Checked 2026-12-19

Token limits — context 256,000 (combined), input unverified, output unverified. Vision supported, tools supported, structured output supported. Reasoning billing: unknown. Text-generation scope. Limits refer to documented default inference.

Global USD text inference. Batch text rates use the documented 50% factor.

- standard — Standard input $0.15 / output $0.60. batch input $0.075 / output $0.30.

Price sources — [mistral-pricing](https://docs.mistral.ai/inference/pricing), [mistral-batch](https://docs.mistral.ai/inference/batch-processing). Limits and capabilities — [mistral-small](https://docs.mistral.ai/models/mistral-small-4-0-26-03).

Cache unknown — Current global pricing lists no verified cached input rate for this model. [mistral-pricing](https://docs.mistral.ai/inference/pricing), [mistral-caching](https://docs.mistral.ai/inference/conversations/advanced/prompt-caching).

Batch — 24-hour window. Cache compatibility unknown. 24 hours is the default timeout. No combined cache discount is assumed. [mistral-small](https://docs.mistral.ai/models/mistral-small-4-0-26-03), [mistral-batch](https://docs.mistral.ai/inference/batch-processing), [mistral-batch-api](https://docs.mistral.ai/api/endpoint/batch).

Regional premiums, non-text inference and reasoning-token detail are excluded.

### Ministral 3 (3B)

Catalog ID `mistral.ministral-3-3b-25-12` · API ID `ministral-3-3b-25-12` · Developer Mistral AI · active · Product tier economical · Checked 2026-12-19

Token limits — context 256,000 (combined), input unverified, output unverified. Vision supported, tools supported, structured output supported. Reasoning billing: unknown. Text-generation scope. Limits refer to documented default inference.

Global USD text inference. Batch text rates use the documented 50% factor.

- standard — Standard input $0.10 / output $0.10. batch input $0.05 / output $0.05.

Price sources — [mistral-pricing](https://docs.mistral.ai/inference/pricing), [mistral-batch](https://docs.mistral.ai/inference/batch-processing). Limits and capabilities — [mistral-ministral](https://docs.mistral.ai/models/ministral-3-3b-25-12).

Cache unknown — Current global pricing lists no verified cached input rate for this model. [mistral-pricing](https://docs.mistral.ai/inference/pricing), [mistral-caching](https://docs.mistral.ai/inference/conversations/advanced/prompt-caching).

Batch — 24-hour window. Cache compatibility unknown. 24 hours is the default timeout. No combined cache discount is assumed. [mistral-ministral](https://docs.mistral.ai/models/ministral-3-3b-25-12), [mistral-batch](https://docs.mistral.ai/inference/batch-processing), [mistral-batch-api](https://docs.mistral.ai/api/endpoint/batch).

Regional premiums, non-text inference and reasoning-token detail are excluded.

## DeepSeek

### DeepSeek V4 Pro

Catalog ID `deepseek.deepseek-v4-pro` · API ID `deepseek-v4-pro` · Developer DeepSeek · active · Product tier flagship · Checked 2026-12-19

Token limits — context 1,048,576 (combined), input unverified, output 393,216. Vision unsupported, tools supported, structured output unverified. Reasoning billing: output-tokens. JSON object mode and tool calls are documented. Strict structured output is not represented.

Peak is 01:00–04:00 and 06:00–10:00 UTC on weekdays excluding Chinese public holidays. Off-peak covers all other times. Traffic schedule is required.

- peak hours — Standard input $1.32 / output $3.96. cached input $0.044.

- off-peak hours — Standard input $0.66 / output $1.98. cached input $0.022.

Price sources — [deepseek-pricing](https://api-docs.deepseek.com/quick_start/pricing/). Limits and capabilities — [deepseek-pricing](https://api-docs.deepseek.com/quick_start/pricing/), [deepseek-model-api](https://api-docs.deepseek.com/api/list-models/), [deepseek-output-usage](https://api-docs.deepseek.com/guides/responses_api/).

Cache — Exact minimum unverified. Best effort; unused entries generally clear within hours to days. A hit requires matching a persisted prefix unit. Cache miss and hit rates are time-dependent. [deepseek-pricing](https://api-docs.deepseek.com/quick_start/pricing/), [deepseek-caching](https://api-docs.deepseek.com/guides/kv_cache/).

Batch unknown — No first-party batch rate or eligibility verified for the current direct API models. [deepseek-pricing](https://api-docs.deepseek.com/quick_start/pricing/).

Two distinct direct API models. Baseline and cache need peak/off-peak usage allocation.

### DeepSeek V4.1 Flash

Catalog ID `deepseek.deepseek-flash` · API ID `deepseek-flash` · Developer DeepSeek · active · Product tier economical · Checked 2026-12-19

Token limits — context 1,048,576 (combined), input unverified, output 393,216. Vision supported, tools supported, structured output unverified. Reasoning billing: output-tokens. JSON object mode and tool calls are documented. Strict structured output is not represented.

Peak is 01:00–04:00 and 06:00–10:00 UTC on weekdays excluding Chinese public holidays. Off-peak covers all other times. Traffic schedule is required.

- peak hours — Standard input $0.30 / output $1.20. cached input $0.006.

- off-peak hours — Standard input $0.15 / output $0.60. cached input $0.003.

Price sources — [deepseek-pricing](https://api-docs.deepseek.com/quick_start/pricing/). Limits and capabilities — [deepseek-pricing](https://api-docs.deepseek.com/quick_start/pricing/), [deepseek-model-api](https://api-docs.deepseek.com/api/list-models/), [deepseek-output-usage](https://api-docs.deepseek.com/guides/responses_api/).

Cache — Exact minimum unverified. Best effort; unused entries generally clear within hours to days. A hit requires matching a persisted prefix unit. Cache miss and hit rates are time-dependent. [deepseek-pricing](https://api-docs.deepseek.com/quick_start/pricing/), [deepseek-caching](https://api-docs.deepseek.com/guides/kv_cache/).

Batch unknown — No first-party batch rate or eligibility verified for the current direct API models. [deepseek-pricing](https://api-docs.deepseek.com/quick_start/pricing/).

Two distinct direct API models. Baseline and cache need peak/off-peak usage allocation.

## Groq (hosted open-weight)

### GPT-OSS 120B

Catalog ID `groq.openai.gpt-oss-120b` · API ID `openai/gpt-oss-120b` · Developer OpenAI · active · Product tier flagship · Checked 2026-12-19

Token limits — context 131,072 (combined), input unverified, output 65,536. Vision unsupported, tools supported, structured output supported. Reasoning billing: output-tokens. Text-generation scope. Limits refer to documented default inference.

GroqCloud standard developer text rates. Batch prices use the documented 50% factor.

- standard — Standard input $0.33 / output $0.71. cached input $0.17. batch input $0.165 / output $0.355.

Price sources — [groq-models](https://console.groq.com/docs/models), [groq-gpt-oss-120](https://console.groq.com/docs/model/openai/gpt-oss-120b), [groq-batch](https://console.groq.com/docs/batch). Limits and capabilities — [groq-models](https://console.groq.com/docs/models), [groq-gpt-oss-120](https://console.groq.com/docs/model/openai/gpt-oss-120b), [groq-reasoning](https://console.groq.com/docs/reasoning).

Cache — Exact minimum unverified. Entries expire after two hours of inactivity. Exact prefix required. Model-specific minimum is unverified. Displayed rates differ in precision from the generic 50% statement. [groq-caching](https://console.groq.com/docs/prompt-caching), [groq-gpt-oss-120](https://console.groq.com/docs/model/openai/gpt-oss-120b).

Batch — 24-hour window. Cache compatibility unsupported. Select the 24-hour async chat completions window. Cache discounts never stack with Groq batch. [groq-batch](https://console.groq.com/docs/batch).

Groq serves the model and bills usage. OpenAI develops the weights.

### GPT-OSS 20B

Catalog ID `groq.openai.gpt-oss-20b` · API ID `openai/gpt-oss-20b` · Developer OpenAI · active · Product tier economical · Checked 2026-12-19

Token limits — context 131,072 (combined), input unverified, output 65,536. Vision unsupported, tools supported, structured output supported. Reasoning billing: output-tokens. Text-generation scope. Limits refer to documented default inference.

GroqCloud standard developer text rates. Batch prices use the documented 50% factor.

- standard — Standard input $0.17 / output $0.36. cached input $0.09. batch input $0.085 / output $0.18.

Price sources — [groq-models](https://console.groq.com/docs/models), [groq-gpt-oss-20](https://console.groq.com/docs/model/openai/gpt-oss-20b), [groq-batch](https://console.groq.com/docs/batch). Limits and capabilities — [groq-models](https://console.groq.com/docs/models), [groq-gpt-oss-20](https://console.groq.com/docs/model/openai/gpt-oss-20b), [groq-reasoning](https://console.groq.com/docs/reasoning).

Cache — Exact minimum unverified. Entries expire after two hours of inactivity. Exact prefix required. Model-specific minimum is unverified. Displayed rates differ in precision from the generic 50% statement. [groq-caching](https://console.groq.com/docs/prompt-caching), [groq-gpt-oss-20](https://console.groq.com/docs/model/openai/gpt-oss-20b).

Batch — 24-hour window. Cache compatibility unsupported. Select the 24-hour async chat completions window. Cache discounts never stack with Groq batch. [groq-batch](https://console.groq.com/docs/batch).

Groq serves the model and bills usage. OpenAI develops the weights.

## Source register

- `openai-astra` · OpenAI · [GPT-6.3 Astra API model card](https://developers.openai.com/api/docs/models/gpt-6.3-astra) · Checked 2026-12-19.
  Models: `gpt-6.3-astra`.
  Claims: Exact maximum input, output and combined context limits plus request-dependent pricing. Limitations: Default API text token limits; endpoint and reasoning settings may affect the available budget.

- `openai-pricing` · OpenAI · [OpenAI API pricing](https://developers.openai.com/api/docs/pricing) · Checked 2026-12-19.
  Models: `gpt-6.3-astra`, `gpt-6.2-sol`, `gpt-6.1-terra`, `gpt-6-luna`.
  Claims: Standard and Batch input, output and cache rates for both input-length bands. Limitations: Short rates apply through 272,000 input tokens. The entire request moves to Long rates above that threshold. Other processing tiers and tool fees excluded.

- `openai-models` · OpenAI · [OpenAI model comparison](https://developers.openai.com/api/docs/models) · Checked 2026-12-19.
  Models: `gpt-6.3-astra`, `gpt-6.2-sol`, `gpt-6.1-terra`, `gpt-6-luna`.
  Claims: Current model IDs, context/output limits, model positioning and capabilities. Limitations: Provider product positioning is task guidance. It is not independent comparative evaluation.

- `openai-caching` · OpenAI · [OpenAI prompt caching](https://developers.openai.com/api/docs/guides/prompt-caching) · Checked 2026-12-19.
  Models: `gpt-6.3-astra`, `gpt-6.2-sol`, `gpt-6.1-terra`, `gpt-6-luna`.
  Claims: Minimum eligible prefix, cache breakpoint behavior, total write rates and lifetimes. Limitations: Reuse is best effort. Model and endpoint affect eligible prefix and write options.

- `openai-batch` · OpenAI · [OpenAI Batch API](https://developers.openai.com/api/docs/guides/batch) · Checked 2026-12-19.
  Models: `gpt-6.3-astra`, `gpt-6.2-sol`, `gpt-6.1-terra`, `gpt-6-luna`.
  Claims: Async batch eligibility and 24-hour expiration. Limitations: Unfinished requests may expire.

- `openai-reasoning` · OpenAI · [OpenAI reasoning models](https://developers.openai.com/api/docs/guides/reasoning) · Checked 2026-12-19.
  Models: `gpt-6.3-astra`, `gpt-6.2-sol`, `gpt-6.1-terra`, `gpt-6-luna`.
  Claims: Reasoning tokens count toward billed output and output limits. Limitations: Visible text alone understates billed output.

- `anthropic-pricing` · Anthropic · [Claude API pricing](https://platform.claude.com/docs/en/about-claude/pricing) · Checked 2026-12-19.
  Models: `claude-fable-5-2`, `claude-opus-5-5`, `claude-sonnet-5-5`, `claude-haiku-5-5`.
  Claims: Direct API standard, cache and batch rates, Haiku prompt threshold. Limitations: Non-direct platforms, residency, fast mode and tool charges are outside the selected rates.

- `anthropic-models` · Anthropic · [Claude models overview](https://platform.claude.com/docs/en/models/overview) · Checked 2026-12-19.
  Models: `claude-fable-5-2`, `claude-opus-5-5`, `claude-sonnet-5-5`, `claude-haiku-5-5`.
  Claims: Current Claude API IDs, token limits, vision, tool use and use-case guidance. Limitations: Use-case guidance comes from the supplier.

- `anthropic-caching` · Anthropic · [Claude prompt caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching) · Checked 2026-12-19.
  Models: `claude-fable-5-2`, `claude-opus-5-5`, `claude-sonnet-5-5`, `claude-haiku-5-5`.
  Claims: 512-token cache minimums, 5-minute and 1-hour write rates and batch interaction. Limitations: Batch hits are opportunistic. Breakpoint and TTL ordering rules apply.

- `anthropic-batch` · Anthropic · [Claude Message Batches](https://platform.claude.com/docs/en/build-with-claude/batch-processing) · Checked 2026-12-19.
  Models: `claude-fable-5-2`, `claude-opus-5-5`, `claude-sonnet-5-5`, `claude-haiku-5-5`.
  Claims: Half-price Messages batches and batch expiry. Limitations: Cache effectiveness can vary as batches process asynchronously.

- `anthropic-thinking` · Anthropic · [Claude thinking](https://platform.claude.com/docs/en/about-claude/models/extended-thinking-models) · Checked 2026-12-19.
  Models: `claude-fable-5-2`, `claude-opus-5-5`, `claude-sonnet-5-5`, `claude-haiku-5-5`.
  Claims: Thinking tokens are billed as output and count toward max_tokens. Limitations: Prior thinking may contribute input tokens depending on model and API.

- `google-selection` · Google Gemini · [Gemini Developer API model selection](https://aistudio.google.com/docs/choosing-a-model) · Checked 2026-12-19.
  Models: `gemini-4-carbon`, `gemini-4-neon`, `gemini-3.5-flash-lite`.
  Claims: Current general-purpose lineup and documented task fit. Limitations: Guidance and examples come from Google. No workload-specific parity established.

- `google-caching` · Google Gemini · [Gemini context caching](https://aistudio.google.com/docs/caching) · Checked 2026-12-19.
  Models: `gemini-4-carbon`, `gemini-4-neon`, `gemini-3.5-flash-lite`.
  Claims: Implicit cache rules and explicit cache storage behavior. Limitations: Implicit cache retention and hits are best effort; explicit caching is model dependent.

- `google-batch` · Google Gemini · [Gemini Batch API](https://aistudio.google.com/docs/batch-api) · Checked 2026-12-19.
  Models: `gemini-4-carbon`, `gemini-4-neon`, `gemini-3.5-flash-lite`.
  Claims: Asynchronous batches and intended 24-hour turnaround. Limitations: Target turnaround is not a guarantee.

- `google-carbon` · Google Gemini · [Gemini Carbon model, capabilities and pricing](https://aistudio.google.com/docs/models/gemini-4-carbon) · Checked 2026-12-19.
  Models: `gemini-4-carbon`.
  Claims: Stable API ID, token limits, standard and batch rates, cached input and thinking-token billing. Limitations: Gemini Developer API paid tier. Long decode, grounding, tool charges, priority and flex excluded.

- `google-neon` · Google Gemini · [Gemini Neon model, capabilities and pricing](https://aistudio.google.com/docs/models/gemini-4-neon) · Checked 2026-12-19.
  Models: `gemini-4-neon`.
  Claims: Stable API ID, token limits, standard and batch rates, cached input and thinking-token billing. Limitations: Gemini Developer API paid tier. Long decode, grounding, tool charges, priority and flex excluded.

- `google-flash-lite` · Google Gemini · [Gemini 3.5 Flash-Lite model, capabilities and pricing](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite) · Checked 2026-12-19.
  Models: `gemini-3.5-flash-lite`.
  Claims: Stable API ID, token limits, standard and batch rates, cached input and thinking-token billing. Limitations: Gemini Developer API paid tier. Long decode, grounding, tool charges, priority and flex excluded.

- `mistral-pricing` · Mistral · [Mistral inference pricing](https://docs.mistral.ai/inference/pricing) · Checked 2026-12-19.
  Models: `mistral-large-4-0`, `mistral-small-4-0-26-03`, `ministral-3-3b-25-12`.
  Claims: Global USD standard per-token prices and listed cached input rates. Limitations: Regional inference, priority and non-token products excluded. A dash is not a zero rate.

- `mistral-caching` · Mistral · [Mistral prompt caching](https://docs.mistral.ai/inference/conversations/advanced/prompt-caching) · Checked 2026-12-19.
  Models: `mistral-large-4-0`, `mistral-small-4-0-26-03`, `ministral-3-3b-25-12`.
  Claims: Exact shared prefix and prompt_cache_key; actual cached tokens billed separately. Limitations: No reliable retention or per-model minimum established. Do not infer missing model rates.

- `mistral-batch` · Mistral · [Mistral Batch Processing](https://docs.mistral.ai/inference/batch-processing) · Checked 2026-12-19.
  Models: `mistral-large-4-0`, `mistral-small-4-0-26-03`, `ministral-3-3b-25-12`.
  Claims: Documented asynchronous inference at half the synchronous rate. Limitations: No verified cache/batch interaction for these entries.

- `mistral-batch-api` · Mistral · [Mistral Batch API reference](https://docs.mistral.ai/api/endpoint/batch) · Checked 2026-12-19.
  Models: `mistral-large-4-0`, `mistral-small-4-0-26-03`, `ministral-3-3b-25-12`.
  Claims: Batch timeout defaults to 24 hours and can be configured between 1 and 168 hours. Limitations: Timeout bounds execution. It does not guarantee completion.

- `mistral-large` · Mistral · [Mistral Large 4 model card](https://docs.mistral.ai/models/mistral-large-4-0) · Checked 2026-12-19.
  Models: `mistral-large-4-0`.
  Claims: GA model ID, context, documented tasks, structured output, tools and batching. Limitations: A separate maximum output limit was not established.

- `mistral-small` · Mistral · [Mistral Small 4 model card](https://docs.mistral.ai/models/mistral-small-4-0-26-03) · Checked 2026-12-19.
  Models: `mistral-small-4-0-26-03`.
  Claims: GA model ID, context, documented tasks, structured output, tools and batching. Limitations: A separate maximum output limit was not established.

- `mistral-ministral` · Mistral · [Ministral 3 (3B) model card](https://docs.mistral.ai/models/ministral-3-3b-25-12) · Checked 2026-12-19.
  Models: `ministral-3-3b-25-12`.
  Claims: GA model ID, context, documented tasks, structured output, tools and batching. Limitations: A separate maximum output limit was not established.

- `deepseek-pricing` · DeepSeek · [DeepSeek API models and pricing](https://api-docs.deepseek.com/quick_start/pricing/) · Checked 2026-12-19.
  Models: `deepseek-v4-pro`, `deepseek-flash`.
  Claims: Current API IDs, supported capabilities and peak/off-peak cache hit, miss and output rates. Limitations: Legacy aliases route to current models. Peak periods use a Chinese holiday calendar.

- `deepseek-model-api` · DeepSeek · [DeepSeek List Models API](https://api-docs.deepseek.com/api/list-models/) · Checked 2026-12-19.
  Models: `deepseek-v4-pro`, `deepseek-flash`.
  Claims: Model response distinguishes exact context and output limits from abbreviated marketing limits. Limitations: Documentation advertises the contract. No API calls with credentials were performed.

- `deepseek-caching` · DeepSeek · [DeepSeek context caching](https://api-docs.deepseek.com/guides/kv_cache/) · Checked 2026-12-19.
  Models: `deepseek-v4-pro`, `deepseek-flash`.
  Claims: Automatic disk caching, persisted prefix units and best-effort retention. Limitations: No fixed TTL or universal prefix size assumed.

- `deepseek-pro-eval` · DeepSeek · [DeepSeek API changelog, V4 Pro GA update](https://api-docs.deepseek.com/updates/) · Checked 2026-12-19.
  Models: `deepseek-v4-pro`.
  Claims: Provider reports Terminal Bench 2.1, NL2Repo and DeepSWE for V4 Pro GA. Limitations: Provider scores are harness-specific and apply to the published snapshot.

- `deepseek-flash-eval` · DeepSeek · [DeepSeek V4.1 Flash 1214 release](https://api-docs.deepseek.com/news/news261214/) · Checked 2026-12-19.
  Models: `deepseek-flash`.
  Claims: DeepSWE and Terminal-Bench results for V4.1 Flash 1214. Limitations: Provider reports results with particular harness and effort settings. No cross-harness comparison.

- `groq-models` · Groq (hosted open-weight) · [GroqCloud supported models](https://console.groq.com/docs/models) · Checked 2026-12-19.
  Models: `openai/gpt-oss-120b`, `openai/gpt-oss-20b`.
  Claims: Production classification, standard USD rates, context and maximum completion tokens. Limitations: Other text models are preview or require enterprise pricing in the inspected list.

- `groq-caching` · Groq (hosted open-weight) · [GroqCloud prompt caching](https://console.groq.com/docs/prompt-caching) · Checked 2026-12-19.
  Models: `openai/gpt-oss-120b`, `openai/gpt-oss-20b`.
  Claims: Automatic caching, model eligibility, generic discount and two-hour inactivity expiry. Limitations: Generic 50% read guidance has more implied precision than the displayed model-card rates.

- `groq-batch` · Groq (hosted open-weight) · [Groq Batch API](https://console.groq.com/docs/batch) · Checked 2026-12-19.
  Models: `openai/gpt-oss-120b`, `openai/gpt-oss-20b`.
  Claims: 50% batch factor, supported models, 24-hour to seven-day window and explicit no-stacking rule. Limitations: Limited to documented endpoints, no cache pricing in batch.

- `groq-gpt-oss-120` · Groq (hosted open-weight) · [GroqCloud GPT-OSS 120B model card](https://console.groq.com/docs/model/openai/gpt-oss-120b) · Checked 2026-12-19.
  Models: `openai/gpt-oss-120b`.
  Claims: Groq model-specific displayed input, cache and output rates; token limits and documented use cases. Limitations: Cache rates shown to two decimal places. Treat them as published display rates and verify effective precision against billing before estimating.

- `groq-gpt-oss-20` · Groq (hosted open-weight) · [GroqCloud GPT-OSS 20B model card](https://console.groq.com/docs/model/openai/gpt-oss-20b) · Checked 2026-12-19.
  Models: `openai/gpt-oss-20b`.
  Claims: Groq model-specific displayed input, cache and output rates; token limits and documented use cases. Limitations: Cache rates shown to two decimal places. Treat them as published display rates and verify effective precision against billing before estimating.

- `deepseek-output-usage` · DeepSeek · [DeepSeek Responses API guide](https://api-docs.deepseek.com/guides/responses_api/) · Checked 2026-12-19.
  Models: `deepseek-v4-pro`, `deepseek-flash`.
  Claims: The output-token usage breakdown includes reasoning tokens. Limitations: Billing follows model pricing and usage; visible text alone does not measure output.

- `groq-reasoning` · Groq (hosted open-weight) · [Groq reasoning guide](https://console.groq.com/docs/reasoning) · Checked 2026-12-19.
  Models: `openai/gpt-oss-120b`, `openai/gpt-oss-20b`.
  Claims: Groq counts reasoning as part of the token output for supported reasoning models. Limitations: Reasoning effort affects usage. Use completion-token usage from the inference provider.

- `anthropic-sonnet-eval` · Anthropic · [Anthropic Claude Sonnet 5.5 release and evaluation](https://www.anthropic.com/claude-sonnet-5-5) · Checked 2026-12-19.
  Models: `claude-sonnet-5-5`.
  Claims: Reports relative Sonnet 5.5 results for Terminal-Bench 4.0, FrontierCode and CursorBench. Limitations: Benchmarks use specific effort settings and scaffolding. Relative performance varies with benchmark and task.

- `mistral-ministral-intended-use` · Mistral · [Ministral 3B technical documentation, intended use](https://legal.mistral.ai/documents/Ministral%203%20-%203B%20-%20Technical%20Documentation%20for%20Downstream%20Providers.pdf#page=6) · Checked 2026-12-19.
  Models: `ministral-3-3b-25-12`.
  Claims: Names text classification, extraction, and retrieval-augmented generation as intended applications. Limitations: Model-developer intended use, with no calibrated quality threshold for the hosted API.

- `groq-gpt-oss-eval` · Groq (hosted open-weight) · [OpenAI gpt-oss evaluations](https://openai.com/index/introducing-gpt-oss/#evaluations) · Checked 2026-12-19.
  Models: `openai/gpt-oss-120b`, `openai/gpt-oss-20b`.
  Claims: Developer publishes Codeforces competition coding and TauBench tool-use evaluations. Limitations: Developer evaluated weights under its own harness, not a measurement of the hosted Groq endpoint.

- `openai-model-selection` · OpenAI · [OpenAI model selection guide](https://developers.openai.com/api/docs/guides/model-selection) · Checked 2026-12-19.
  Models: `gpt-6.1-terra`, `gpt-6-luna`.
  Claims: The guide recommends Terra for concise summaries and Luna for field extraction and routine triage. Limitations: Provider workload guidance. No production accuracy threshold is established.

- `anthropic-haiku-chat` · Anthropic · [Prompting Claude Haiku 5.5](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-haiku-5-5) · Checked 2026-12-19.
  Models: `claude-haiku-5-5`.
  Claims: The model-specific guidance recommends low effort for chat and simple high-volume requests. Limitations: Provider guidance for short, simple chat. It provides no measured multi-turn dialogue quality.

- `anthropic-haiku-legal-summary` · Anthropic · [Legal summarization](https://platform.claude.com/docs/en/about-claude/use-case-guides/legal-summarization) · Checked 2026-12-19.
  Models: `claude-haiku-5-5`.
  Claims: The provider demonstrates document summarization with Haiku 5.5 and describes the length bands. Limitations: Demonstration on legal documents. No general summary fidelity benchmark.

- `anthropic-sonnet-documents` · Anthropic · [Summarization with Claude](https://platform.claude.com/cookbook/capabilities-summarization-guide) · Checked 2026-12-19.
  Models: `claude-sonnet-5-5`.
  Claims: The cookbook invokes Sonnet 5.5 to extract relevant clauses from a given document for a query. Limitations: The published evaluation example uses older models. Only the exact-model demonstration supports this classification.

- `openai-sol` · OpenAI · [GPT-6.2 Sol API model card](https://developers.openai.com/api/docs/models/gpt-6.2-sol) · Checked 2026-12-20.
  Models: `gpt-6.2-sol`.
  Claims: Publishes the separate 922,000-token input limit, 1,050,000-token combined context and 128,000-token output limit. Limitations: Default text API limits. Request overhead and endpoint constraints can further reduce usable token budgets.

<!-- End generated catalog data -->
