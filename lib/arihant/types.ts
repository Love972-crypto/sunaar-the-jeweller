export type CurrencyCode = "INR";

export type ProviderName = "mock" | "arihant";

export type StockStatus =
  | "in_stock"
  | "low_stock"
  | "made_to_order"
  | "out_of_stock";

export type CertificateType = "BIS_HUID" | "IGI" | "GIA" | "SGL";

export interface ImageAsset {
  src: string;
  alt: string;
  width?: number;
  height?: number;
}

export interface Money {
  amount: number;
  currency: CurrencyCode;
}

/**
 * All monetary values are normalized to rupees, not paise. The final total is
 * authoritative; the component values are retained for an auditable customer
 * price breakdown.
 */
export interface PriceBreakdown {
  currency: CurrencyCode;
  metal: number;
  making: number;
  stones: number;
  certification: number;
  discount: number;
  subtotal: number;
  tax: number;
  taxRate: number;
  total: number;
  calculatedAt: string;
  rateLockMinutes: number;
}

export interface MetalRate {
  metal: "Gold" | "Silver" | "Platinum";
  purity: string;
  pricePerGram: number;
  currency: CurrencyCode;
  asOf: string;
  source: string;
  indicative: boolean;
}

export interface StoreStock {
  storeId: string;
  storeName: string;
  city: string;
  quantity: number;
  status: StockStatus;
  updatedAt: string;
}

export interface StockSummary {
  status: StockStatus;
  totalQuantity: number;
  madeToOrder: boolean;
  dispatchDays: number;
  stores: StoreStock[];
}

export interface ProductCertificate {
  type: CertificateType;
  number: string;
  issuer: string;
  label: string;
  verificationUrl?: string;
}

export interface Gemstone {
  name: string;
  type: "natural" | "lab_grown" | "polki" | "kundan";
  count: number;
  carat: number;
  shape?: string;
  colour?: string;
  clarity?: string;
}

export interface ProductCollectionRef {
  slug: string;
  name: string;
}

export interface Product {
  id: string;
  sku: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  category:
    | "Necklaces"
    | "Earrings"
    | "Rings"
    | "Bangles"
    | "Pendants"
    | "Bridal Sets";
  collection: ProductCollectionRef;
  price: PriceBreakdown;
  images: ImageAsset[];
  metal: "Gold" | "Silver" | "Platinum";
  purity: "14K" | "18K" | "22K" | "24K" | "950";
  metalColour: "Yellow Gold" | "Rose Gold" | "White Gold" | "Platinum";
  grossWeight: number;
  netMetalWeight: number;
  gemstones: Gemstone[];
  stock: StockSummary;
  certifications: ProductCertificate[];
  featured: boolean;
  customizable: boolean;
  tags: string[];
  craftsmanship: string[];
  care: string;
}

export interface Collection {
  id: string;
  slug: string;
  name: string;
  eyebrow: string;
  description: string;
  heroImage: string;
  heroImageAlt: string;
  productSlugs: string[];
}

export interface IntegrationStatus {
  requestedProvider: ProviderName;
  resolvedProvider: ProviderName;
  isMock: boolean;
  fallbackUsed: boolean;
  fallbackReason?:
    | "unsupported_provider"
    | "configuration_missing"
    | "provider_unavailable"
    | "invalid_provider_payload";
  fetchedAt: string;
}

export interface CatalogData {
  version: string;
  generatedAt: string;
  metalRates: MetalRate[];
  collections: Collection[];
  products: Product[];
}

export interface Catalog extends CatalogData {
  integration: IntegrationStatus;
}

export interface CatalogProvider {
  readonly name: ProviderName;
  getCatalog(): Promise<CatalogData>;
}

export class ArihantIntegrationError extends Error {
  readonly code:
    | "configuration_missing"
    | "provider_unavailable"
    | "invalid_provider_payload";

  constructor(
    code: ArihantIntegrationError["code"],
    message: string,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = "ArihantIntegrationError";
    this.code = code;
  }
}
