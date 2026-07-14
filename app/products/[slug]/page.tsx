/* eslint-disable @next/next/no-img-element -- Arihant asset hosts are runtime-configured and validated server-side. */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  formatINR,
  getCatalog,
  getFeaturedProducts,
  getProductBySlug,
  type StockStatus,
} from "@/lib/arihant";
import { CommerceProductActions } from "@/components/CommerceExperience";

function availabilityLabel(status: StockStatus) {
  switch (status) {
    case "in_stock":
      return "In stock";
    case "low_stock":
      return "Only a few left";
    case "made_to_order":
      return "Made to order";
    case "out_of_stock":
      return "Currently unavailable";
  }
}

export async function generateStaticParams() {
  const catalog = await getCatalog();
  return catalog.products.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);

  if (!product) {
    return { title: "Jewellery not found" };
  }

  return {
    title: product.name,
    description: `${product.name} in ${product.purity} ${product.metal}, handcrafted by Sunaar. View exact pricing, certification and availability.`,
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [productValue, featuredValue, catalog] = await Promise.all([
    getProductBySlug(slug),
    getFeaturedProducts(),
    getCatalog(),
  ]);
  const product = productValue;

  if (!product) {
    notFound();
  }

  const stock = product.stock;
  const featured = featuredValue
    .filter((item) => item.id !== product.id)
    .slice(0, 3);
  const stockLabel = availabilityLabel(stock.status);
  const availableStores = stock.stores.filter((store) => store.quantity > 0);
  const hallmark = product.certifications.find(
    (certificate) => certificate.type === "BIS_HUID",
  );

  return (
    <main className="page-shell product-detail-page">
      <nav aria-label="Breadcrumb">
        <ol className="breadcrumb">
          <li>
            <Link href="/">Home</Link>
          </li>
          <li>
            <Link href="/collections">Collections</Link>
          </li>
          <li>
            <Link href={`/collections/${product.collection.slug}`}>
              {product.collection.name}
            </Link>
          </li>
          <li aria-current="page">{product.name}</li>
        </ol>
      </nav>

      <article className="product-detail">
        <section className="product-gallery" aria-label={`${product.name} images`}>
          {product.images.length > 0 ? (
            product.images.map((image, index) => (
              <figure
                className={`product-gallery-item${index === 0 ? " product-gallery-primary product-gallery-item-primary" : ""}`}
                key={`${image.src}-${index}`}
              >
                <img
                  src={image.src}
                  alt={image.alt || `${product.name}, view ${index + 1}`}
                  loading={index === 0 ? "eager" : "lazy"}
                />
              </figure>
            ))
          ) : (
            <div className="product-media-placeholder" role="img" aria-label={product.name} />
          )}
        </section>

        <div className="product-summary">
          <p className="product-kicker">{product.collection.name}</p>
          <h1 className="product-title">{product.name}</h1>
          <p className="product-tagline">{product.tagline}</p>
          <p className="product-reference">Reference {product.sku}</p>
          <p className="product-price">{formatINR(product.price.total)}</p>
          <p className="product-tax-note">Inclusive of applicable taxes</p>
          <p className="product-description">{product.description}</p>

          <div className="product-availability" role="status">
            <span
              className={`status-dot${stock.status === "out_of_stock" ? " status-dot-muted" : ""}`}
              aria-hidden="true"
            />
            <span>{stockLabel}</span>
            {stock.totalQuantity > 0 ? (
              <small>
                {stock.totalQuantity === 1
                  ? "One piece available"
                  : `${stock.totalQuantity} pieces available`}
              </small>
            ) : (
              <small>Estimated dispatch in {stock.dispatchDays} days</small>
            )}
          </div>

          <div className="product-actions">
            {catalog.integration.isMock ? (
              <p className="demo-disclosure" role="status">
                Preview catalogue: live price, stock and checkout activate only after Arihant verification.
              </p>
            ) : null}
            <CommerceProductActions
              appointmentHref="/appointments"
              product={{
                id: product.id,
                name: product.name,
                collection: product.collection.name,
                price: product.price.total,
                image: product.images[0]?.src ?? "",
                alt: product.images[0]?.alt || product.name,
                href: `/products/${product.slug}`,
                badge: stockLabel,
                material: `${product.purity} ${product.metal}`,
                availability: !catalog.integration.isMock && stock.status !== "out_of_stock",
              }}
            />
          </div>

          <p className="product-assistance">
            Need help choosing?{" "}
            <Link href="/appointments">Speak with a jewellery expert</Link>.
          </p>

          <details className="price-panel" open>
            <summary>Transparent price breakdown</summary>
            <dl className="price-breakdown">
              <div className="price-row">
                <dt>Metal value</dt>
                <dd>{formatINR(product.price.metal)}</dd>
              </div>
              <div className="price-row">
                <dt>Diamond &amp; gemstone value</dt>
                <dd>{formatINR(product.price.stones)}</dd>
              </div>
              <div className="price-row">
                <dt>Making charges</dt>
                <dd>{formatINR(product.price.making)}</dd>
              </div>
              {product.price.certification > 0 ? (
                <div className="price-row">
                  <dt>Certification</dt>
                  <dd>{formatINR(product.price.certification)}</dd>
                </div>
              ) : null}
              {product.price.discount > 0 ? (
                <div className="price-row price-discount">
                  <dt>Price adjustment</dt>
                  <dd>−{formatINR(product.price.discount)}</dd>
                </div>
              ) : null}
              <div className="price-row">
                <dt>Tax ({Math.round(product.price.taxRate * 100)}%)</dt>
                <dd>{formatINR(product.price.tax)}</dd>
              </div>
              <div className="price-row price-total">
                <dt>Total</dt>
                <dd>{formatINR(product.price.total)}</dd>
              </div>
            </dl>
            <p className="price-disclaimer">
              Final price is re-verified against the live metal rate and exact
              piece weight before payment. Rate lock: {product.price.rateLockMinutes}
              {" "}minutes.
            </p>
          </details>

          <dl className="detail-list" aria-label="Product details">
            <div className="detail-item">
              <dt>Metal</dt>
              <dd>
                {product.purity} {product.metal}
              </dd>
            </div>
            <div className="detail-item">
              <dt>Gross weight</dt>
              <dd>{product.grossWeight.toFixed(2)} g</dd>
            </div>
            <div className="detail-item">
              <dt>Availability</dt>
              <dd>
                {stockLabel} · dispatch in {stock.dispatchDays} day
                {stock.dispatchDays === 1 ? "" : "s"}
              </dd>
            </div>
            <div className="detail-item">
              <dt>Showroom stock</dt>
              <dd>
                {availableStores.length > 0
                  ? availableStores
                      .map((store) => `${store.storeName}, ${store.city}`)
                      .join(" · ")
                  : "Available to order with a jewellery expert"}
              </dd>
            </div>
          </dl>

          <div className="product-detail-notes">
            <details>
              <summary>Craftsmanship</summary>
              <ul>
                {product.craftsmanship.map((detail) => (
                  <li key={detail}>{detail}</li>
                ))}
              </ul>
            </details>
            <details>
              <summary>Care</summary>
              <p>{product.care}</p>
            </details>
          </div>
        </div>
      </article>

      <section className="section product-assurance-section" aria-labelledby="assurance-heading">
        <div className="section-heading">
          <p className="section-kicker">Clarity in every detail</p>
          <h2 id="assurance-heading">Made precious. Kept transparent.</h2>
        </div>
        <div className="trust-grid">
          <article className="trust-card">
            <span className="trust-card-icon" aria-hidden="true">◇</span>
            <h3>BIS hallmark &amp; HUID</h3>
            {hallmark ? (
              <p>
                {hallmark.label} · HUID {hallmark.number}, issued by {hallmark.issuer}.
              </p>
            ) : (
              <p>
                Eligible gold pieces carry their unique hallmark details, also
                recorded on your invoice.
              </p>
            )}
          </article>
          <article className="trust-card">
            <span className="trust-card-icon" aria-hidden="true">✦</span>
            <h3>Independent certification</h3>
            {product.certifications.length > 0 ? (
              <ul className="certification-list">
                {product.certifications.map((certification) => (
                  <li key={`${certification.type}-${certification.number}`}>
                    <strong>{certification.label}</strong>
                    <span>
                      {certification.issuer} · {certification.number}
                    </span>
                    {certification.verificationUrl ? (
                      <a
                        href={certification.verificationUrl}
                        rel="noreferrer"
                        target="_blank"
                      >
                        Verify report
                        <span className="sr-only"> (opens in a new tab)</span>
                      </a>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : (
              <p>Relevant diamond or gemstone certificates accompany the piece.</p>
            )}
          </article>
          <article className="trust-card">
            <span className="trust-card-icon" aria-hidden="true">⌂</span>
            <h3>Insured delivery</h3>
            <p>
              Tamper-evident, insured delivery with secure handover, or collect
              in person from the showroom.
            </p>
          </article>
        </div>
      </section>

      {featured.length > 0 ? (
        <section className="section" aria-labelledby="related-heading">
          <div className="section-heading section-heading-split">
            <div>
              <p className="section-kicker">Continue exploring</p>
              <h2 id="related-heading">You may also love</h2>
            </div>
            <Link className="text-link" href="/collections">
              View all collections <span aria-hidden="true">↗</span>
            </Link>
          </div>
          <div className="product-grid product-grid-related">
            {featured.map((item) => (
              <article className="product-card" key={item.id}>
                <Link className="product-card-link" href={`/products/${item.slug}`}>
                  <div className="product-card-media product-media">
                    {item.images?.[0] ? (
                      <img
                        src={item.images[0].src}
                        alt={item.images[0].alt || item.name}
                        loading="lazy"
                      />
                    ) : (
                      <span className="product-media-placeholder" />
                    )}
                  </div>
                  <div className="product-card-copy product-copy">
                    <p className="product-card-meta">{item.collection.name}</p>
                    <h3>{item.name}</h3>
                    <p className="product-card-price">{formatINR(item.price.total)}</p>
                  </div>
                </Link>
              </article>
            ))}
          </div>
        </section>
      ) : null}
    </main>
  );
}
