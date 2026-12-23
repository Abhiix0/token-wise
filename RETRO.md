# Retrospective

## 1. The production report-saving failure

The hardest bug was a disabled save action on the deployed results page. Locally I could reach the report flow. In production both report actions were disabled and the API returned HTTP 503. That combination narrowed the problem down: the application was declaring the service unavailable before it attempted to persist the report. A database write test by itself would have missed the failing condition.

The configured TOKENWISE_ORIGIN ended in a slash. JavaScript's URL.origin returned the same scheme and host without the slash. A strict comparison treated those representations as different. The fix normalized the canonical origin and made the page and submission handler use the same runtime readiness check. The regression coverage exercises the configuration difference that had escaped local verification.

What convinced me was the hosted journey after the hotfix. An anonymous save returned 200 and the resulting link opened in a fresh browser context. That last step checked what the person sharing a report actually needed. I now treat local persistence, deployed configuration and opening the resulting link as three distinct pieces of release evidence. [Hotfix](https://github.com/Abhiix0/token-wise/commit/1f6f7c3e5b294174b3385343ef36e5bcd0c7e27a)

## 2. Choosing the extraction provider

I initially considered OpenAI and Google Gemini for their established APIs and structured-output support. Looking at the actual form changed my provider choice. The user supplies a description, and the application needs a short list of fields such as request volume, model and average token counts. There is no reason for a frontier model to calculate what a million tokens cost. The versioned catalog and deterministic engine already own that decision.

I chose GPT-OSS 20B through Groq for a lightweight extraction experience. Responsiveness and cost motivated the choice. I did not run a comparative latency benchmark. The output still has to pass independent Zod validation, and the person who supplied the workload reviews the editable fields. Model choice therefore does not change the arithmetic or give an unreviewed answer authority over a financial estimate.

The operational side mattered too. The server reserves a conservative amount before calling the provider and settles usage in a durable ledger. A failed extraction still leaves a usable manual form. That made the dependency small enough to justify including it in the product.

## 3. When valid structured output missed two zeroes

In hosted testing I described a customer-support workload with no repeated input prefix and no requests that could wait twenty-four hours. The model picked up the provider, model, monthly volume, token counts, task and quality requirement. Two percentage fields still needed attention. A human reading the description could tell that both answers were zero, but the extracted form left them unresolved.

The difference matters financially. An explicit zero tells the engine that the workload cannot benefit from that particular lever. An unknown value means the application lacks evidence. Filling missing percentages automatically would hide the extraction error and could turn a conditional recommendation into a misleading claim. I could inspect the extracted fields and correct them before submitting the workload.

The shipped prompt asks for explicit missing values, and the application records inferred fields, validates model identifiers and requires review. Manual entry remains available when extraction fails. The hosted observation shows the limit of those controls: a response can meet its JSON schema and still miss a fact. I have evidence of that production example, but no dated earlier prompt response establishing a before-and-after improvement.

## 4. How I used AI coding tools

I used ChatGPT to organize the requirements into phases, compare architectural options, review repository snapshots and turn a broad product goal into focused engineering instructions. Claude supported planning and review through research and product discovery. Codex implemented features, wrote and ran tests, corrected defects, maintained documentation and delivered changes through GitHub. I directed the architecture and decided which features belonged in the MVP, the order of work, production configuration and acceptance.

One place where my review changed the outcome was report saving. Local verification gave the implementation a clean result, but the deployed interface disabled both report actions. Manual hosted testing exposed the canonical-origin mismatch. Correcting it required a targeted change, regression coverage and a fresh check on the public host. A green test suite had answered a narrower question than the one I needed to answer before release.

I apply the same standard to documentation. A plausible interview quote, a claimed provider benchmark or an estimated number of hours cannot become evidence because a tool writes it fluently. I can delegate implementation and test execution while still checking what a result demonstrates and deciding which limitations to disclose.

## 5. Self-assessment

These are my proposed ratings, pending final approval.

**Discipline — 8/10.** I divided the work into verifiable phases and maintained a roadmap across several days, although I had to reconstruct parts of the daily documentation from the repository and confirm my hours afterwards.

**Code quality — 8/10.** Typed validation, exact financial calculations, versioned pricing and isolated server integrations give me confidence in the main path, while remaining coverage gaps and complexity in the provider boundaries leave room for improvement.

**Design sense — 9/10.** I kept the Ledger Glacier identity consistent across workload entry, results and public reports, and preserved the typography while correcting the mobile header and headline shifts that appeared during font loading.

**Problem-solving — 9/10.** The strongest examples were reconciling each savings figure, recovering report submissions safely and tracing the deployed configuration error and layout shifts to specific causes that could be checked after a fix.

**Product thinking — 8/10.** I chose a specific user who owns an LLM bill and gave that person a no-login route from workload to shareable evidence, but still need genuine conversations to establish which recommendations those users would act on.
