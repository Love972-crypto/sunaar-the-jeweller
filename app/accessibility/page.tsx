import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Accessibility",
  description: "Sunaar's commitment to an inclusive digital jewellery experience.",
};

export default function AccessibilityPage() {
  return (
    <main className="page-shell legal-page">
      <nav aria-label="Breadcrumb"><ol className="breadcrumb"><li><Link href="/">Home</Link></li><li aria-current="page">Accessibility</li></ol></nav>
      <article className="section legal-copy">
        <p className="page-eyebrow">Accessibility</p>
        <h1 className="page-title">Designed to welcome everyone.</h1>
        <p className="page-lede">Sunaar is being built for keyboard, touch, screen-reader and reduced-motion use across mobile and desktop.</p>
        <h2>What is included</h2>
        <p>Clear landmarks, visible focus, labelled controls, trapped and restorable dialog focus, text alternatives, responsive layouts and reduced-motion preferences are part of this preview.</p>
        <h2>Tell us what gets in the way</h2>
        <p>If any part of the experience is difficult to use, share the page and the assistive technology involved through the private appointment form so the team can investigate.</p>
        <Link className="button button-secondary" href="/appointments">Contact the concierge</Link>
      </article>
    </main>
  );
}
