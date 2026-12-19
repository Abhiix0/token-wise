import Link from "next/link";

export default function NotFound() {
  return (
    <section className="shell screen">
      <p className="eyebrow">404</p>
      <h1 className="screen-heading">Page not found.</h1>
      <p className="lede">Check the report link, or open the public example.</p>
      <div className="actions report-actions"><Link className="button" href="/report/example">View example report</Link><Link className="text-action" href="/">Return home</Link></div>
    </section>
  );
}
