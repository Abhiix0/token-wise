import type { Metadata } from "next";
import localFont from "next/font/local";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import "@fontsource/ibm-plex-mono/latin-400.css";
import "@/styles/globals.css";

const geist = localFont({
  src: "../../node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2",
  weight: "100 900", display: "swap", adjustFontFallback: false,
  fallback: ["TokenWise Sans Fallback", "Arial", "sans-serif"], variable: "--tokenwise-geist",
});
const instrument = localFont({
  src: [
    { path: "../../node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../../node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff2", weight: "400", style: "italic" },
  ],
  display: "swap", adjustFontFallback: false,
  fallback: ["TokenWise Serif Fallback", "Georgia", "serif"], variable: "--tokenwise-instrument",
});

export const metadata: Metadata = {
  title: { default: "TokenWise · LLM Cost Optimizer", template: "%s · TokenWise" },
  description: "Understand your LLM spend and explore ways to optimize it.",
};

const navigation = [["How it works", "how-it-works"], ["Models", "models"], ["Pricing data", "pricing"], ["FAQ", "faq"]];

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={geist.variable + " " + instrument.variable}>
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <header className="shell site-header">
          <Link className="brand" href="/" prefetch={false}>
            <svg aria-hidden="true" viewBox="0 0 32 32" width="30" height="30">
              <path fill="currentColor" d="M2 24l7-5v9l-7 3zm10-9l7-5v15l-7 3zM22 6l8-5v18l-8 5z"/>
              <path fill="#A8CDE0" d="M2 24l7-5v3l-7 5zm10-9l7-5v3l-7 5z"/>
            </svg>
            TokenWise
          </Link>
          <span className="site-tag">LLM Cost Optimizer</span>
          <nav aria-label="Main navigation">
            {navigation.map(([label, id]) => <Link key={id} href={`/#${id}`} prefetch={false}>{label}</Link>)}
          </nav>
          <Link className="button header-cta" href="/optimizer" prefetch={false}>Analyze Workload <ArrowUpRight size={17} aria-hidden="true"/></Link>
        </header>
        <main id="main" tabIndex={-1}>{children}</main>
        <footer className="shell site-footer"><Link href="/" prefetch={false}>TokenWise</Link><Link href="/#pricing" prefetch={false}>Pricing and methodology</Link></footer>
      </body>
    </html>
  );
}
