import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Shipping and Returns",
  description: "Preview of Sunaar delivery, inspection and return service.",
};

export default function ShippingReturnsPage() {
  return (
    <main className="page-shell legal-page">
      <nav aria-label="Breadcrumb"><ol className="breadcrumb"><li><Link href="/">Home</Link></li><li aria-current="page">Shipping &amp; returns</li></ol></nav>
      <article className="section legal-copy">
        <p className="page-eyebrow">Client care</p>
        <h1 className="page-title">Handled with care, end to end.</h1>
        <p className="page-lede">The intended service includes insured, tracked and discreet delivery with a handover check for fine-jewellery orders.</p>
        <h2>Before production launch</h2>
        <p>Sunaar must publish the verified serviceable pincodes, dispatch windows, insurance limits, exchange eligibility, cancellation rules and return inspection timeline. No sample stock shown here is promised for delivery.</p>
        <h2>Need a specific date?</h2>
        <p>Use a private appointment to discuss an occasion or delivery window. The concierge can confirm feasibility after live inventory verification.</p>
        <Link className="button button-secondary" href="/appointments">Ask the concierge</Link>
      </article>
    </main>
  );
}
