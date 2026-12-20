# Model quality tiers

## Classification method

The [December 20 P07A audit](docs/P07A_CATALOG_AUDIT.md) retains the evidence-backed task classifications and records the unresolved middle-tier coverage for DeepSeek and Groq. Product tier and task quality are separate judgments.

Catalog placements apply to a model and task together. Provider product tier describes a provider's lineup and availability. Task quality describes a reviewed use case. A balanced model can be capable for code and have unknown quality for summarization.

**Frontier** identifies a documented top-capability option for demanding work in the relevant family or evaluation. **Capable** marks a documented fit for ordinary or scoped workloads. **Economical** identifies a cost- or latency-sensitive model with task-specific evidence. We require evidence tied to the model and task for every placement. A published evaluation or a specific provider-described intended use can support a placement. A price, parameter count, feature checkbox, or generic marketing claim alone is insufficient.

Published evaluations record results for a particular configuration. The tier is TokenWise engineering judgment. Provider benchmarks can vary by test version, harness, prompt, tool access, inference settings, sampling and reasoning effort. Academic and vendor evaluations do not prove equivalent performance on a production workload. Evaluate on representative examples before changing a model. A confirmed endpoint can be selectable as a current model while quality eligibility is unknown for any task. The future engine must exclude unknown classifications from automatic recommendation eligibility.

The source register in [PRICING_SOURCES.md](PRICING_SOURCES.md) records verification dates, model identifiers, source claims and evidence limits.

<!-- Generated from validated catalog data -->

Catalog **2026-12-20.1**.

## Chat

- **GPT-6.1 Terra** (`openai.gpt-6.1-terra`) — **capable**. Clear natural writing is a documented strength for ordinary conversational responses. Evidence type: documented-use-case. Provider description. No calibrated conversational benchmark used. [openai-models](https://developers.openai.com/api/docs/models).

- **Claude Haiku 5.5** (`anthropic.claude-haiku-5-5`) — **economical**. Anthropic explicitly recommends this model at low effort for short, latency-sensitive chat. Evidence type: documented-use-case. Use the tier for simple dialogue. Test long turns, instruction retention and application-specific response quality. [anthropic-haiku-chat](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-haiku-5-5).

- **Gemini 3.5 Flash-Lite** (`google.gemini-3.5-flash-lite`) — **economical**. Google recommends this model at minimal thinking for fast chat. Evidence type: documented-use-case. Provider guidance concerns simple, latency-sensitive conversation. Validate multi-turn fidelity on representative transcripts. [google-selection](https://aistudio.google.com/docs/choosing-a-model).

Other models have unknown quality for this task.

## Classification and extraction

- **GPT-6 Luna** (`openai.gpt-6-luna`) — **economical**. The provider recommends Luna for bounded field extraction and routine triage. Evidence type: documented-use-case. Documented use case. Test schema fidelity and edge cases on representative inputs. [openai-model-selection](https://developers.openai.com/api/docs/guides/model-selection).

- **Claude Sonnet 5.5** (`anthropic.claude-sonnet-5-5`) — **economical**. The worked example extracts relevant legal clauses from document text against a query. Evidence type: documented-use-case. No measured accuracy on a representative classification or structured extraction dataset. [anthropic-sonnet-documents](https://platform.claude.com/cookbook/capabilities-summarization-guide).

- **Claude Haiku 5.5** (`anthropic.claude-haiku-5-5`) — **economical**. Anthropic targets high-volume classification and extraction with Haiku. Evidence type: documented-use-case. Provider use-case guidance. Accuracy must be checked on representative labeled documents. [anthropic-models](https://platform.claude.com/docs/en/models/overview).

- **Gemini 3.5 Flash-Lite** (`google.gemini-3.5-flash-lite`) — **economical**. Google targets high-volume simple data processing with the Flash-Lite model. Evidence type: documented-use-case. Documented workload fit. Measure schema accuracy, especially on difficult inputs. [google-flash-lite](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite).

- **Ministral 3 (3B)** (`mistral.ministral-3-3b-25-12`) — **economical**. Developer documentation specifically supports classification and extraction on a compact model. Evidence type: documented-use-case. Intended use evidence. Verify field accuracy on representative inputs. [mistral-ministral-intended-use](https://legal.mistral.ai/documents/Ministral%203%20-%203B%20-%20Technical%20Documentation%20for%20Downstream%20Providers.pdf#page=6).

Other models have unknown quality for this task.

## Summarization

- **GPT-6.1 Terra** (`openai.gpt-6.1-terra`) — **capable**. OpenAI explicitly describes concise summarization as a Terra use case. Evidence type: documented-use-case. Provider guidance. Factual fidelity for long or specialized input needs separate validation. [openai-model-selection](https://developers.openai.com/api/docs/guides/model-selection).

- **Claude Haiku 5.5** (`anthropic.claude-haiku-5-5`) — **economical**. Anthropic demonstrates the exact model in a document summarization workflow. Evidence type: documented-use-case. Provider example supports basic summarization. Evaluate omissions, fidelity and domain-specific requirements. [anthropic-haiku-legal-summary](https://platform.claude.com/docs/en/about-claude/use-case-guides/legal-summarization).

- **Gemini 3.5 Flash-Lite** (`google.gemini-3.5-flash-lite`) — **economical**. Google recommends Flash-Lite for high-volume summarization. Evidence type: documented-use-case. Provider workload guidance. Long documents and factual fidelity need separate validation. [google-selection](https://aistudio.google.com/docs/choosing-a-model).

Other models have unknown quality for this task.

## Code generation

- **GPT-6.3 Astra** (`openai.gpt-6.3-astra`) — **frontier**. OpenAI identifies Astra as its strongest option for complex coding. Evidence type: documented-use-case. Provider model guidance. Repository, harness and reasoning effort affect results. [openai-models](https://developers.openai.com/api/docs/models).

- **GPT-6.2 Sol** (`openai.gpt-6.2-sol`) — **capable**. OpenAI describes Sol as its everyday coding model. Evidence type: documented-use-case. Provider use-case positioning, without a model-equivalence claim. [openai-models](https://developers.openai.com/api/docs/models).

- **Claude Opus 5.5** (`anthropic.claude-opus-5-5`) — **frontier**. Anthropic positions Opus for long-running agentic coding. Evidence type: documented-use-case. Provider task positioning. A tenant's repository tasks and tooling can differ substantially. [anthropic-models](https://platform.claude.com/docs/en/models/overview).

- **Claude Sonnet 5.5** (`anthropic.claude-sonnet-5-5`) — **capable**. Published terminal and repository benchmarks support scoped coding tasks. Evidence type: published-evaluation. Provider results change with effort and harness. Model ordering differs across benchmarks. [anthropic-sonnet-eval](https://www.anthropic.com/claude-sonnet-5-5).

- **Gemini Carbon** (`google.gemini-4-carbon`) — **frontier**. Google uses Carbon for deep analysis of subtle distributed code issues. Evidence type: documented-use-case. Provider example. No repository-specific evaluation. [google-selection](https://aistudio.google.com/docs/choosing-a-model).

- **Gemini Neon** (`google.gemini-4-neon`) — **capable**. Google places Neon between the fastest and deepest reasoning options for code tasks. Evidence type: documented-use-case. Provider positioning. Benchmark conditions and reasoning levels can change results. [google-selection](https://aistudio.google.com/docs/choosing-a-model).

- **Mistral Small 4** (`mistral.mistral-small-4-0-26-03`) — **capable**. The Small 4 model card describes the unified architecture as replacing Devstral-style coding alongside general instruction and reasoning. Evidence type: documented-use-case. Provider positioning, without an independent benchmark threshold. [mistral-small](https://docs.mistral.ai/models/mistral-small-4-0-26-03).

- **DeepSeek V4 Pro** (`deepseek.deepseek-v4-pro`) — **frontier**. The GA release documents repository and terminal coding benchmarks for the Pro snapshot. Evidence type: published-evaluation. Provider-reported evaluations with specific harnesses, versions and effort. Scores across releases are not directly comparable. [deepseek-pro-eval](https://api-docs.deepseek.com/updates/).

- **DeepSeek V4.1 Flash** (`deepseek.deepseek-flash`) — **capable**. DeepSWE and terminal results support coding suitability for the Flash snapshot. Evidence type: published-evaluation. Provider-reported evaluations with specific harnesses, versions and effort. Scores across releases are not directly comparable. [deepseek-flash-eval](https://api-docs.deepseek.com/news/news261214/).

- **GPT-OSS 120B** (`groq.openai.gpt-oss-120b`) — **capable**. The model developer reports competitive Codeforces performance against its reference reasoning models. Evidence type: published-evaluation. Competition coding is narrower than repository maintenance. Hosting and inference settings can differ. [groq-gpt-oss-eval](https://openai.com/index/introducing-gpt-oss/#evaluations).

- **GPT-OSS 20B** (`groq.openai.gpt-oss-20b`) — **economical**. Groq documents affordable coding use and reports a repository coding evaluation. Evidence type: published-evaluation. Provider-reported performance. The hosting card does not fully specify the evaluation harness. [groq-gpt-oss-20](https://console.groq.com/docs/model/openai/gpt-oss-20b).

Other models have unknown quality for this task.

## RAG and question answering

- **Claude Sonnet 5.5** (`anthropic.claude-sonnet-5-5`) — **economical**. The exact model extracts query-relevant evidence from a supplied document in a provider RAG workflow. Evidence type: documented-use-case. Supports straightforward provided-context evidence retrieval. No exact-model benchmark for answer grounding, citation accuracy or abstention. [anthropic-sonnet-documents](https://platform.claude.com/cookbook/capabilities-summarization-guide).

- **Ministral 3 (3B)** (`mistral.ministral-3-3b-25-12`) — **economical**. Developer documentation explicitly supports retrieval-grounded question answering. Evidence type: documented-use-case. Measure retrieval quality and groundedness together; the model card does not isolate either. [mistral-ministral-intended-use](https://legal.mistral.ai/documents/Ministral%203%20-%203B%20-%20Technical%20Documentation%20for%20Downstream%20Providers.pdf#page=6).

Other models have unknown quality for this task.

## Agentic and multi-step

- **GPT-6.2 Sol** (`openai.gpt-6.2-sol`) — **capable**. OpenAI lists powering agents at scale as a target workload. Evidence type: documented-use-case. Tool reliability varies by harness and reasoning effort. [openai-models](https://developers.openai.com/api/docs/models).

- **Claude Fable 5.2** (`anthropic.claude-fable-5-2`) — **frontier**. Anthropic explicitly recommends Fable for demanding, long-horizon agent work. Evidence type: documented-use-case. Provider use-case guidance. Real agents depend on tool setup and task horizon. [anthropic-models](https://platform.claude.com/docs/en/models/overview).

- **Gemini Carbon** (`google.gemini-4-carbon`) — **frontier**. Google recommends Carbon for long-horizon work and deep verification. Evidence type: documented-use-case. Provider guidance. Performance depends on orchestration and tool quality. [google-selection](https://aistudio.google.com/docs/choosing-a-model).

- **Mistral Large 4** (`mistral.mistral-large-4-0`) — **frontier**. Mistral describes Large 4 as its most capable agentic coding model and documents tool use. Evidence type: documented-use-case. Provider guidance restricted to its model family and supported use cases. [mistral-large](https://docs.mistral.ai/models/mistral-large-4-0).

- **GPT-OSS 120B** (`groq.openai.gpt-oss-120b`) — **capable**. The Groq deployment card describes multi-step agent workflows, long context and tool use. Evidence type: documented-use-case. Provider deployment guidance. Quantization, effort and tools affect performance. [groq-gpt-oss-120](https://console.groq.com/docs/model/openai/gpt-oss-120b).

Other models have unknown quality for this task.

<!-- End generated catalog data -->
