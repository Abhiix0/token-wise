# P07B performance and usability audit

Started from `dfa9a52914ca5634f8594cfedf900b2af114b01c` on December 21, 2026 IST. The assignment's mobile thresholds are Performance ≥85, Accessibility ≥90 and Best Practices ≥90. P07B additionally targets CLS ≤0.1 and Performance ≥90.

## Hosted baseline and method

Lighthouse CLI 13.9.1 and Playwright Chromium audited [the canonical homepage](https://token-wise-three.vercel.app/) using the default mobile form factor, simulated throttling, 150 ms RTT, 1,638.4 Kbps throughput and a 4× CPU multiplier. Each invocation started a new browser. Wall-clock CPU contention and varying network timing make TBT and Speed Index noisier than layout geometry.

| Baseline run (Dec 21 UTC) | Perf | A11y | BP | SEO | FCP (s) | LCP (s) | TBT (ms) | CLS | SI (s) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 04:12:10 | 59 | 100 | 96 | 100 | 1.283 | 1.283 | 2325 | 0.2303 | 3.611 |
| 04:13:30 | 70 | 100 | 96 | 100 | 1.238 | 1.238 | 737.5 | 0.2302 | 2.531 |
| 04:18:33 | 92 | 100 | 96 | 100 | 1.104 | 1.104 | 340 | 0.0000 | 1.964 |
| Median | **70** | **100** | **96** | **100** | **1.238** | **1.238** | **737.5** | **0.2302** | **2.531** |

The previous PageSpeed Insights runs were reported as 89/100/100/100, with CLS 0.231. Those historical runs used a different execution environment and are recorded in [production verification](PRODUCTION_VERIFICATION.md).

## Confirmed causes and changes

- In a cold 360 px Chromium trace the header's flex wrapping gave its CTA a separate row before the font arrived. The CTA returned to the first row, shifting navigation and the entire main region up 45.6 px. That event accounted for CLS 0.199. Explicit mobile header rows prevent that reflow.
- At 412 px with delayed fonts, the landing heading lost a line after load. Its actions and figure moved up 52.5 px in one layout shift of 0.230. SVG and the rotated cards moved with the figure. The edge fallback is now metric-adjusted against the existing Instrument Serif and Geist, and a short three-line reserve protects widths up to 380 px. The spacing follows headline line height and does not limit larger content. The same actual font faces and design colors are retained.
- The baseline browser loaded additional optimizer JavaScript and multiple RSC prefetch responses while idle on the landing page. The site shell and homepage now fetch those routes on activation. This trades some first-click navigation latency for less landing-page work. Catalog disclosures remain server-rendered.
- Lighthouse reported one console network error for the missing default favicon. Next.js now serves the existing TokenWise mark through the app icon convention.

## Responsive and accessibility verification

The existing primary-route checks now cover 320, 360, 390, 768, 1024, 1440 and 1920 px. The delayed-font regression covers 320, 360 and 412 px and compares pre- and post-load element positions without requiring a load time. Database-backed flows check the mobile report and browser recovery. The keyboard FAQ test verifies native disclosure state and the privacy description. Existing tests cover skip navigation, focus appearance, accessible errors, receipt focus and return focus. The CSS reduced-motion rule and text waterfall are intact. A Lighthouse accessibility score is automated evidence and does not replace a full screen-reader audit.

[Desktop landing](screenshots/p07b-landing-1440.png) · [Mobile landing](screenshots/p07b-landing-390.png) · [Mobile privacy disclosure](screenshots/p07b-privacy-390.png)

Post-deployment measurements and smoke evidence are recorded after the canonical release check. No pricing, model tier, financial engine, report schema or ledger changes are part of P07B.
