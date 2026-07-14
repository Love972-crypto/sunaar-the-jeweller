/* eslint-disable @next/next/no-img-element -- Arihant asset hosts are runtime-configured and validated server-side. */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  formatINR,
  getCollectionBySlug,
  getCollectionProducts,
  getCollections,
  type Product,
} from "@/lib/arihant";

function availabilityLabel(stock: Product["stock"]) {
  switch (stock.status) {
    case "in_stock":
      return "Ready to ship";
    case "low_stock":
      return "Only a few left";
    case "made_to_order":
      return "Made to order";
    case "out_of_stock":
      return "Currently unavailable";
  }
}

export async function generateStaticParams() {
  const collections = await getCollections();
  return collections.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const collection = await getCollectionBySlug(slug);

  if (!collection) {
    return { title: "Collection not found" };
  }

  return {
    title: `${collection.name} Jewellery`,
    description: collection.description,
  };
}

export default async function CollectionPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [collection, products] = await Promise.all([
    getCollectionBySlug(slug),
    getCollectionProducts(slug),
  ]);

  if (!collection) {
    notFound();
  }

  return (
    <main className="page-shell collection-detail-page">
      <nav aria-label="Breadcrumb">
        <ol className="breadcrumb">
          <li>
            <Link href="/">Home</Link>
          </li>
          <li>
            <Link href="/collections">Collections</Link>
          </li>
          <li aria-current="page">{collection.name}</li>
        </ol>
      </nav>

      <header className="collection-hero">
        <div className="collection-hero-media">
          <img src={collection.heroImage} alt={collection.heroImageAlt} />
        </div>
        <div className="collection-hero-copy">
          <p className="page-eyebrow">Sunaar collection</p>
          <h1 className="page-title">{collection.name}</h1>
          <p className="page-lede">{collection.description}</p>
          <a className="text-link" href="#collection-pieces">
            View the pieces <span aria-hidden="true">↓</span>
          </a>
        </div>
      </header>

      <section
        className="section collection-products"
        id="collection-pieces"
        aria-labelledby="collection-pieces-heading"
      >
        <div className="section-heading section-heading-split">
          <div>
            <p className="section-kicker">{products.length} pieces</p>
            <h2 id="collection-pieces-heading">Explore the collection</h2>
          </div>
          <div className="filter-chips" aria-label="Collection details">
            <span>Hand-finished</span>
            <span>Certified</span>
            <span>Complimentary consultation</span>
          </div>
        </div>

        {products.length > 0 ? (
          <div className="product-grid">
            {products.map((product, index) => {
              const image = product.images?.[0];

              return (
                <article className="product-card" key={product.id}>
                  <Link
                    className="product-card-link"
                    href={`/products/${product.slug}`}
                  >
                    <div className="product-card-media product-media">
                      {image ? (
                        <img
                          src={image.src}
                          alt={image.alt || product.name}
                          loading={index < 2 ? "eager" : "lazy"}
                        />
                      ) : (
                        <span className="product-media-placeholder" />
                      )}
                      <span className="status-pill">
                        {availabilityLabel(product.stock)}
                      </span>
                    </div>
                    <div className="product-card-copy product-copy">
                      <p className="product-card-meta">
                        {product.purity} {product.metal}
                      </p>
                      <h3>{product.name}</h3>
                      <p className="product-card-price">
                        {formatINR(product.price.total)}
                      </p>
                    </div>
                  </Link>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="empty-state">
            <p className="page-eyebrow">Private preview</p>
            <h2>These pieces are currently at the atelier.</h2>
            <p>
              Our jewellery experts can arrange a private viewing or show you
              similar designs over a video consultation.
            </p>
            <Link className="button button-primary" href="/appointments">
              Arrange a private viewing
            </Link>
          </div>
        )}
      </section>

      <aside className="service-banner" aria-label="Personal jewellery service">
        <div>
          <p className="page-eyebrow">A more personal way to choose</p>
          <h2>See it, style it, make it yours.</h2>
        </div>
        <p>
          Meet a Sunaar expert for sizing, styling and thoughtful customisation
          advice—online or at the showroom.
        </p>
        <Link className="button button-secondary" href="/appointments">
          Book a consultation
        </Link>
      </aside>
    </main>
  );
}
