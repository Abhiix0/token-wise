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

## Hosted verification

The corrected frontend deployment used `48decb6361a0e2bcb1ec5ff2dd928fd7198b1066`. Its CSS was independently observed on the canonical host. The initial CI run exposed a 52.5 px movement during the delayed-font test on Linux because the generated fallback named fonts available on Windows. The correction maps Arial and Liberation Sans to the same Geist-compatible metrics and Times New Roman and Liberation Serif to the same Instrument Serif-compatible metrics. The original regression assertions passed on the corrected exact-commit CI. [GitHub Actions](https://github.com/Abhiix0/token-wise/actions/runs/50733860584) · [Vercel](https://vercel.com/abhis-projects-5024a34b/token-wise/Es33XsJY5kbXNXsYMPgyJ58yHx5w)

| Corrected run (Dec 21 UTC) | Perf | A11y | BP | SEO | FCP (s) | LCP (s) | TBT (ms) | CLS | SI (s) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 05:19:09 | 64 | 100 | 100 | 100 | 1.598 | 1.598 | 2976 | 0 | 6.729 |
| 05:21:46 | 62 | 100 | 100 | 100 | 1.080 | 1.080 | 3052 | 0 | 9.472 |
| 05:25:15 | 72 | 100 | 100 | 100 | 1.125 | 1.125 | 1847.5 | 0 | 3.156 |
| Median | **64** | **100** | **100** | **100** | **1.125** | **1.125** | **2976** | **0** | **6.729** |

The first corrected batch improved median CLS by 0.2302 and FCP/LCP by 113 ms. Median TBT and Speed Index worsened and Performance missed the assignment threshold. Lighthouse warned about slow host CPU in the first two runs, whose benchmark indices were 720.5 and 763. Their largest script-time bucket was unattributable. The intermediate deployment scored 95, 97 and 94 with zero CLS, before the Linux fallback correction. Those intermediate scores are retained as context.

| Repeat run (Dec 21 UTC) | Perf | A11y | BP | SEO | FCP (s) | LCP (s) | TBT (ms) | CLS | SI (s) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 05:38:59 | 71 | 100 | 100 | 100 | 1.253 | 1.253 | 2146.5 | 0 | 3.510 |
| 05:41:56 | 69 | 100 | 100 | 100 | 1.061 | 1.061 | 3007 | 0 | 3.732 |
| 05:45:17 | 71 | 100 | 100 | 100 | 1.282 | 1.282 | 2065.5 | 0 | 3.399 |
| Median | **71** | **100** | **100** | **100** | **1.253** | **1.253** | **2146.5** | **0** | **3.510** |

Across all six corrected runs, the median Performance was 70, Accessibility 100, Best Practices 100 and SEO 100. Median FCP/LCP were 1.189 s, TBT 2,561.25 ms, CLS 0 and Speed Index 3.621 s. No layout shifts contributed to CLS on the measured mobile path. Benchmark indices across the repeat batch ranged from 753 to 1085. Host conditions limit attribution of the TBT increase, and the observed public Performance threshold remains unmet on the corrected deployment. See [production verification](PRODUCTION_VERIFICATION.md#p07b-canonical-smoke) for the smoke tests.

No pricing, model tier, financial engine, report schema or ledger changes are part of P07B.
