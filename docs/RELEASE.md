# TokenWise release and hosted acceptance

## Secure configuration checkpoint

1. Confirm the assessment PDF and the approved release window. Check the GitHub repository and intended `main` commit. Create or identify the owner-approved Supabase project, confirm its project reference and migration history, and back up existing production data.
2. Apply `20261219195000_intake_ledger.sql`, `20261219212000_public_reports.sql`, and `20261219224500_report_recovery.sql` in order. Use the explicit remote commands below before the authorized push.
3. Obtain the project's server-side `sb_secret_` key and set `INTAKE_SUPABASE_PROJECT` and `INTAKE_SUPABASE_SECRET_KEY`. The database role behind that key is privileged. Route all public requests through the application and keep the key in the deployment secret store.
4. Create a dedicated Groq extraction key for `GROQ_API_KEY`. Generate independent random secrets for `INTAKE_IP_SECRET` and `REPORTS_IP_SECRET` in a trusted password manager using at least 32 bytes of randomness. Keep them stable across deployments. Rotating the report secret changes request and recipient fingerprints.
5. Verify the Resend domain or follow its supported testing workflow with an authorized recipient. Store `RESEND_API_KEY` and the verified sender address in `RESEND_FROM`.
6. Connect `Abhiix0/token-wise` to Vercel, select `main`, use Node.js 24 and honor the committed lockfile. Set `TOKENWISE_ORIGIN` to the canonical HTTPS origin. A single trailing slash is accepted and removed before requests are validated. Add secrets only to the Production environment. Leave paid features unconfigured in Preview and Development. Never set `REPORTS_LOCAL_RPC_ORIGIN` or `REPORTS_LOCAL_RPC_JWT` on Vercel. Confirm platform-provided ingress headers and environment variables before enabling mutations.
7. Coordinate the migration and app cutover together. The new migration retires the old admission RPC and P05 cannot read version-2 snapshots. Use a forward-compatible application fix for rollback after version-2 writes. Trigger the approved deployment and record its canonical URL, deployment ID, commit, timestamp and status. For manual-only checks, leave AI and email variables unset. Confirm failures are recoverable before making the paid smoke calls.

### Review and apply hosted migrations

If this checkout has no `supabase/config.toml`, run `supabase init` from the repository root to create the local CLI configuration. Then replace `<approved-project-ref>` with the project reference you verified in the Supabase dashboard. With the installed Supabase CLI 2.117.0, pass that same reference to every command so the target is explicit even if the checkout was linked to another project. Use the CLI's secure credential configuration or password prompt.

```text
supabase migration list --project-ref <approved-project-ref>
supabase db push --project-ref <approved-project-ref> --dry-run --skip-vault
```

Review the local and remote migration history and the dry-run output. Stop if the target, migration history, or proposed migrations differ from the approved plan. After owner approval, run the same push without `--dry-run` and list migrations again.

```text
supabase db push --project-ref <approved-project-ref> --skip-vault
supabase migration list --project-ref <approved-project-ref>
```

These commands inspect and apply pending migrations only. Keep Vault and seed operations excluded. Never use `supabase db reset` on the hosted project.

Platform references [Vercel environment variables](https://vercel.com/docs/environment-variables), [Vercel request headers](https://vercel.com/docs/headers/request-headers), [Supabase migrations](https://supabase.com/docs/guides/deployment/database-migrations), [Resend sending](https://resend.com/docs/api-reference/emails/send-email).

## Feature audit

| Feature | Implemented and locally testable | Hosted checkpoint |
| --- | --- | --- |
| Workload input | Multiple persistent editable lines, provider/model, requests, tokens, tasks, quality, prefix and batch | Reload and recalculate on the canonical host |
| Plain-English intake | Structured extraction and independent validation, visible inferences, review, timeout and manual fallback | One authorized Groq call and settlement |
| Deterministic engine | Decimal rates, ranked alternatives, cache/batch/routing, separate fictional Meterline, conditional and partial totals | Compare manual result with regression fixture |
| Results | Spend, estimates, per-workload reasons and alternatives, waterfall and conversion | High, low, zero, partial and unknown journeys |
| Lead capture | Private durable consent records, bounded forms, email leases and rate controls | Authorized contact record, provider acceptance and inbox receipt |
| Shareable reports | Immutable snapshots, isolated public route, canonical metadata and dynamic image | Open a fresh browser and fetch the real preview |

## Catalog review

See the [P07A catalog audit](P07A_CATALOG_AUDIT.md) for the current snapshot and the [production verification record](PRODUCTION_VERIFICATION.md) for the hosted evidence. The December 19 note below records the P06 baseline.

December 19 spot checks covered the documented pricing and lineup across the six provider families and the GPT OSS 20B extraction rate and limit. The release retains snapshot `2026-12-19.3`. Reconfirm the full source register for the owner-confirmed submission week, particularly account access, context bands, cache and batch eligibility, and any new GA endpoints. No authenticated billing data was inspected.

[OpenAI pricing](https://developers.openai.com/api/docs/pricing), [Anthropic pricing](https://platform.claude.com/docs/en/about-claude/pricing), [Gemini Neon rates](https://aistudio.google.com/docs/models/gemini-4-neon), [Mistral pricing](https://docs.mistral.ai/inference/pricing), [DeepSeek pricing](https://api-docs.deepseek.com/quick_start/pricing/), [Groq extraction model](https://console.groq.com/docs/model/openai/gpt-oss-20b).

## Manual acceptance

- Enter a synthetic manual workload, reload, analyze, inspect assumptions and waterfall, then edit and recalculate.
- With the authorized Groq key and ledger, extract one synthetic support workload of 40,000 conversations, 1,200 input and 350 output tokens. Verify inference review, edit one value, analyze, and reconcile reservation, usage and settlement.
- Submit separately consented demonstration interest for representative high and low results. Verify private storage and confirm the UI promises neither a booked meeting nor automated marketing.
- Save a report with an authorized email address. Check report, lead and delivery rows, Resend acceptance, plain text and HTML, actual inbox receipt and canonical HTTPS link. Open it in a clean context and inspect the image and metadata.
- Verify malformed inputs, local saturation tests, unknown and partial results, database and email outage in a controlled environment, and 404 for a missing report. Check keyboard focus, visible text and layouts at 360, 390, 768, 1024 and 1440 pixels.
- Run mobile Lighthouse on the deployed URL. Record URL, time, commit, mode and several runs. Thresholds are Performance 85, Accessibility 90 and Best Practices 90. See the dated hosted measurements in PRODUCTION_VERIFICATION.md.

## Operational privacy

Drafts stay in browser storage. Groq processes descriptions only for AI-assisted extraction. PostgreSQL stores disclosed report content and separately stores purpose-specific private contacts. Resend receives the destination and report-link content. A capability held in session storage recovers the same submission after reload. A closed or cleared browser session may lose that capability. Keep recovery identifiers out of logs, analytics and screenshots.

For authorized removal, locate a report by its public ID and delete exactly that record in a reviewed administrator transaction. Its leads and deliveries cascade. Verify a clean-context lookup returns 404. Previously shared links, emails and third-party preview caches can outlive removal. The application image cache allows up to 300 seconds fresh and 600 seconds stale revalidation. Review orphan admissions and old rate rows with a privileged connection after all quota and recovery windows. Investigate ambiguous provider states before sending another message or adjusting a held AI reservation. No automatic retention deletion runs. See the owner-approved retention periods below.

## Owner-recordable demo and submission

Record the canonical production homepage, a manual workload and reviewed AI extraction, the reconciled waterfall and the separate fictional Meterline scenario. Save a synthetic report, demonstrate optional consent, open its public URL in a clean browser, and show the generated preview. Explain durable abuse controls and show no secrets, private records or identifying data. Verify that the real demo URL is accessible before adding it to the README.

Prepare applicant details, repository URL, deployed HTTPS URL, accessible video URL, CI URL, screenshots, Lighthouse results and final evidence. Confirm all root documents, three genuine interviews, six authentic daily entries and five qualifying Git development days in the confirmed window. The December 22 release review used the original assessment PDF. The owner must separately approve any Google Form submission.

See the [P07B audit](P07B_PERFORMANCE_AUDIT.md) for comparable mobile Lighthouse settings and the final deployment check. Use public routes and existing synthetic reports for verification without additional production writes.

## Retention policy approved for future implementation

Anyone with a public report link can view its disclosed models, volumes and savings. On December 22 Abhinav approved disclosing a 90-day lifetime before new saves, then reviewing expired reports monthly for authorized deletion. Review private consultation and price-drop contacts 90 days after the last consented interaction. Review delivery and quota records after 30 days, preserving unresolved deliveries or reservations until reconciled. Confirm existing links, backup expiry, user notice and deletion requests before adopting a cutoff. Use the reviewed transaction and clean-browser verification above. No retention job is enabled.

For the current release status use [the submission package](SUBMISSION.md). The December 22 Resend domain listing was empty. Use RESEND_FROM with an address on an owner-authorized, provider-verified domain before testing broader delivery.
