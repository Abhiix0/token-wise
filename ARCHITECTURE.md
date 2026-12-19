# TokenWise architecture

## Implemented in P00

```mermaid
flowchart LR
  L[Landing] --> O[Optimizer]
  L --> R[Example analysis]
  R --> P[Public example]
  F[Illustrative fixture] --> L
  F --> R
  F --> P
  O --> D[In-memory draft]
  P --> C[Clipboard action]
```

Next.js App Router routes live under `src/app`. The root layout shares the navigation, footer, metadata, and self-hosted fonts. The report route pre-renders the allowed example ID and rejects unknown IDs. The results route reads an explicit example query parameter. Presentational UI stays in server components. The optimizer editor and clipboard action use client components for browser state and APIs.

Strict TypeScript checks component boundaries. Tailwind loads the shared stylesheet and exposes selected Ledger Glacier tokens. CSS custom properties are the source for semantic roles and responsive presentation. Ripple paths share one SVG component, use per-instance gradient IDs, and sit behind real HTML content. The static decorative artwork does not trigger layout or motion.

## Planned flow after owner approval

Plain-English intake → server-side extraction → schema validation and review → deterministic engine → sanitized immutable report → optional lead capture and transactional email. Manual entry shares the reviewed workload contract and will work when extraction is unavailable. Zod, Supabase, Resend, and an LLM SDK should be added when their features need them.

LLM cost and latency controls are pending. The design calls for bounded input and output, a timeout, per-IP limits, and atomic worst-case spend reservations against a hard daily ceiling. Preserve manual use when extraction or spend controls are unavailable. At 10,000 reports/day, measure read/write patterns, cache public immutable snapshots, index lookups by ID, and process email through an idempotent queue if volume warrants it.

## Scope decisions

P00 uses the requested `/optimizer`, `/results`, and `/report/[id]` routes in place of the PRD's proposed route names. Test alignment and real price evidence take precedence over figures and model names shown in the mockups. The responsive header wraps to keep navigation visible at small widths. Reference artwork is recreated as static SVG contours.
