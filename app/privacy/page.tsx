import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How Sunaar handles appointment and concierge information.",
};

export default function PrivacyPage() {
  return (
    <main className="page-shell legal-page">
      <nav aria-label="Breadcrumb">
        <ol className="breadcrumb">
          <li><Link href="/">Home</Link></li>
          <li aria-current="page">Privacy</li>
        </ol>
      </nav>
      <article className="section legal-copy">
        <p className="page-eyebrow">Privacy</p>
        <h1 className="page-title">Your details stay personal.</h1>
        <p className="page-lede">
          Sunaar uses the information you share only to answer your enquiry,
          prepare your appointment, or provide a service you request.
        </p>
        <h2>Appointment information</h2>
        <p>
          Your name, contact details, city, interests and preferred visit time
          are shared only with the concierge team responsible for your request.
          They are not used for promotional messages without separate consent.
        </p>
        <h2>Your choices</h2>
        <p>
          You may ask to view, correct or delete your information by contacting
          the Sunaar concierge. Production launch requires the final business
          contact, retention period and India DPDP disclosures to be inserted.
        </p>
        <Link className="button button-secondary" href="/appointments">
          Return to appointments
        </Link>
      </article>
    </main>
  );
}
