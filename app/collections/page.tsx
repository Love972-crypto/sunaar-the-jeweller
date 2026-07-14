/* eslint-disable @next/next/no-img-element -- Arihant asset hosts are runtime-configured and validated server-side. */
import type { Metadata } from "next";
import Link from "next/link";
import { getCollections } from "@/lib/arihant";

export const metadata: Metadata = {
  title: "Jewellery Collections",
  description:
    "Explore handcrafted gold, diamond and bridal jewellery collections from Sunaar.",
};

export default async function CollectionsPage() {
  const collections = await getCollections();

  return (
    <main className="page-shell collections-page">
      <nav aria-label="Breadcrumb">
        <ol className="breadcrumb">
          <li>
            <Link href="/">Home</Link>
          </li>
          <li aria-current="page">Collections</li>
        </ol>
      </nav>

      <header className="page-hero page-hero-centered">
        <p className="page-eyebrow">The Sunaar edit</p>
        <h1 className="page-title">Jewels for every chapter</h1>
        <p className="page-lede">
          Modern heirlooms, sculpted by hand and finished with the quiet
          precision that makes every detail feel personal.
        </p>
      </header>

      <section className="section" aria-labelledby="collection-list-heading">
        <div className="section-heading section-heading-split">
          <div>
            <p className="section-kicker">Curated stories</p>
            <h2 id="collection-list-heading">Find your signature</h2>
          </div>
          <p>
            Each collection is designed in small, considered families—from
            effortless daily gold to ceremonial pieces made to be remembered.
          </p>
        </div>

        {collections.length > 0 ? (
          <div className="collection-grid">
            {collections.map((collection, index) => (
              <article className="collection-card" key={collection.slug}>
                <Link
                  className="collection-card-link"
                  href={`/collections/${collection.slug}`}
                  aria-label={`Explore ${collection.name}`}
                >
                  <div className="collection-card-media collection-media">
                    <img
                      src={collection.heroImage}
                      alt={collection.heroImageAlt}
                      loading={index < 2 ? "eager" : "lazy"}
                    />
                    <span className="collection-card-index" aria-hidden="true">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  </div>
                  <div className="collection-card-copy collection-copy">
                    <h3>{collection.name}</h3>
                    <p>{collection.description}</p>
                    <span className="text-link" aria-hidden="true">
                      Discover the collection <span>↗</span>
                    </span>
                  </div>
                </Link>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <p className="page-eyebrow">Coming soon</p>
            <h2>Our new collection is being polished.</h2>
            <p>
              Book a private appointment and we will show you pieces from the
              atelier before they arrive online.
            </p>
            <Link className="button button-primary" href="/appointments">
              Book an appointment
            </Link>
          </div>
        )}
      </section>

      <aside className="collection-note" aria-label="Sunaar craftsmanship">
        <p className="page-eyebrow">Made with meaning</p>
        <p className="collection-note-quote">
          “A beautiful jewel should feel discovered, not simply chosen.”
        </p>
        <Link className="text-link" href="/appointments">
          Meet a jewellery expert <span aria-hidden="true">↗</span>
        </Link>
      </aside>
    </main>
  );
}
