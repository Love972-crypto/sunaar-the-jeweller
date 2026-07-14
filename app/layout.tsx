import type { Metadata } from "next";
import { Cormorant_Garamond, Manrope } from "next/font/google";
import { headers } from "next/headers";
import CommerceExperience, {
  type CommerceNavigationItem,
  type CommerceProduct,
} from "@/components/CommerceExperience";
import { getCatalog } from "@/lib/arihant";
import "./globals.css";

const display = Cormorant_Garamond({
  variable: "--font-sunaar-display",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  display: "swap",
});

const sans = Manrope({
  variable: "--font-sunaar-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host");
  const protocol = requestHeaders.get("x-forwarded-proto") ?? (host?.includes("localhost") ? "http" : "https");
  const origin = host ? `${protocol}://${host}` : "http://localhost:3000";
  const socialImage = new URL("/og.png", origin).toString();

  return {
    metadataBase: new URL(origin),
    title: {
      default: "Sunaar — The Jeweller",
      template: "%s · Sunaar",
    },
    description:
      "Modern Indian jewellery, crafted with the patience of an heirloom and the lightness of now.",
    applicationName: "Sunaar — The Jeweller",
    keywords: [
      "fine jewellery",
      "Indian jewellery",
      "gold jewellery",
      "bridal jewellery",
      "diamond jewellery",
      "Sunaar",
    ],
    icons: {
      icon: "/favicon.png",
      shortcut: "/favicon.png",
    },
    openGraph: {
      type: "website",
      locale: "en_IN",
      title: "Sunaar — Gold, shaped like memory.",
      description: "A contemporary Indian house of fine jewellery.",
      siteName: "Sunaar — The Jeweller",
      images: [{ url: socialImage, width: 1200, height: 630, alt: "Sunaar — Gold, shaped like memory." }],
    },
    twitter: {
      card: "summary_large_image",
      title: "Sunaar — Gold, shaped like memory.",
      description: "A contemporary Indian house of fine jewellery.",
      images: [socialImage],
    },
  };
}

const navigation: readonly CommerceNavigationItem[] = [
  { label: "Collections", href: "/collections" },
  { label: "The wedding edit", href: "/collections/the-wedding-edit" },
  { label: "The atelier", href: "/#craft" },
  { label: "Private viewing", href: "/appointments" },
];

function stockLabel(status: string) {
  if (status === "in_stock") return "Ready to ship";
  if (status === "low_stock") return "Limited availability";
  if (status === "made_to_order") return "Made to order";
  return "Currently unavailable";
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const catalog = await getCatalog();
  const products: CommerceProduct[] = catalog.products.map((product) => ({
    id: product.id,
    name: product.name,
    collection: product.collection.name,
    price: product.price.total,
    image: product.images[0]?.src ?? "/sunaar-ring.webp",
    alt: product.images[0]?.alt ?? product.name,
    href: `/products/${product.slug}`,
    badge: catalog.integration.isMock ? "Demo data" : stockLabel(product.stock.status),
    material: `${product.purity} ${product.metal}`,
    availability: catalog.integration.isMock
      ? "Arihant verification required"
      : stockLabel(product.stock.status),
  }));

  return (
    <html lang="en-IN">
      <body className={`${display.variable} ${sans.variable}`}>
        <CommerceExperience
          products={products}
          navigation={navigation}
          showProductShowcase
          showcasePath="/"
          showcaseEyebrow="The Sunaar selection"
          showcaseTitle="Objects of lasting beauty"
          showcaseDescription="Transparent sample pricing, considered proportions and pieces ready for Arihant verification."
          contactEmail={process.env.NEXT_PUBLIC_CONCIERGE_EMAIL ?? ""}
          supportPhone={process.env.NEXT_PUBLIC_CONCIERGE_PHONE ?? ""}
        >
          {children}
        </CommerceExperience>
      </body>
    </html>
  );
}
