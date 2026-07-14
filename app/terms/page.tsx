import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Terms of Use",
  description: "Terms for using the Sunaar jewellery preview.",
};

export default function TermsPage() {
  return (
    <main className="page-shell legal-page">
      <nav aria-label="Breadcrumb"><ol className="breadcrumb"><li><Link href="/">Home</Link></li><li aria-current="page">Terms</li></ol></nav>
      <article className="section legal-copy">
        <p className="page-eyebrow">Terms of use</p>
        <h1 className="page-title">A clear beginning.</h1>
        <p className="page-lede">This build is a private storefront preview. Catalogue prices, stock, store details and checkout remain sample data until the live Arihant connection is verified.</p>
        <h2>Product information</h2>
        <p>Descriptions and imagery demonstrate the intended experience. A live sale must use the current Arihant price, weight, tax, certificate and inventory response as the source of truth.</p>
        <h2>Appointments and payments</h2>
        <p>Appointment delivery activates only when the secure CRM webhook is configured. This preview does not accept payment, reserve inventory or create an order.</p>
        <Link className="button button-secondary" href="/collections">Explore collections</Link>
      </article>
    </main>
  );
}
