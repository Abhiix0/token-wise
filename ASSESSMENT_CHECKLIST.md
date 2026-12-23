# Assessment compliance checklist

Source: eight-page Credex Web Development Intern Assignment, Round 1, Meterline (fictional). Released December 18, 2026; deadline December 24, 2026 at 11:59 PM IST. This checklist reflects the December 23 audit of the December 22 repository snapshot. The detailed [submission matrix](docs/SUBMISSION.md) is the release status authority.

## Six MVP features

| Requirement | Status | Evidence |
| --- | --- | --- |
| Multi-line workload input, required fields, reload persistence and six provider families | PARTIAL | Manual and reviewed extraction flows implemented; two families lack a documented third tier. [Pricing](PRICING_SOURCES.md) |
| Plain-English AI extraction, schema validation, user review, manual failure fallback | PASS (documented) | [Prompts](PROMPTS.md) · [Tests](TESTS.md) |
| Deterministic engine, model downgrade, caching, batch, routing and separate 20% Meterline scenario | PASS (documented) | [Architecture](ARCHITECTURE.md) · [Model tiers](MODEL_TIERS.md) |
| Results, alternatives, cost breakdown, savings-based conversion | PASS (documented) | [Production evidence](docs/PRODUCTION_VERIFICATION.md) |
| Private lead storage, transactional email, per-IP limits, hard daily spend ceiling | PARTIAL | Storage and controls tested; general-recipient email is unverified, and the onboarding test succeeded for the owner only. |
| Public report, sanitized data, dynamic Open Graph and X metadata | PASS (documented) | [Production evidence](docs/PRODUCTION_VERIFICATION.md) |

## Engineering and submission

| Requirement | Status |
| --- | --- |
| Required root Markdown files and CI workflow | Present; content gaps below |
| README intro, screenshots, setup/deploy, five decisions and production link | Present |
| Accessible demo video link in README | Omitted at owner request. Owner will enter the URL in the form. |
| Architecture diagram, flow, stack, LLM bounds and 10,000-report/day discussion | Present |
| Minimum tests and green latest main CI | 135 unit, 36 ordinary browser and three database browser tests passed locally. Exact revision evidence is in the submission handoff. |
| Mobile Lighthouse 85 / 90 / 90 | December 23 CLI median 89 / 100 / 100. One Performance score was 75. |
| Pricing and tier evidence | Present; two lineup exceptions disclosed |
| Prompt evolution and failed early input | Production failure documented; dated early-version example remains unverified |
| Six authentic daily build log entries | Six entries, 17 owner-confirmed hours |
| Five qualifying Git dates | See the release identity and Git history linked in the submission handoff. |
| Five retrospective answers, 150–400 words each | Draft present; owner approval required |
| GTM, unit economics, metrics within limits | Present |
| Landing headline, subheadline, CTA, labeled social proof, five FAQ | Present |
| Three real 10–15 minute interviews, 150–300 words each, 3+ direct quotes each | BLOCKED: zero qualifying interviews documented; four aggregate survey responses are separate evidence |
| Public repo, deployed URL and one Google Form response | Repo and deployment documented; form not submitted |

## Final owner gate

- Check signed-out video playback and audio, then enter its URL in the official form.
- Complete and document the three qualifying conversations using real notes and approved quotations.
- Approve the retrospective wording and proposed ratings.
- Review the exact revision, CI and deployment evidence in the submission handoff.
- Review catalog and email exceptions in the [submission matrix](docs/SUBMISSION.md).
- Submit the official form once after owner review. Do not claim missing mandatory evidence was completed.
