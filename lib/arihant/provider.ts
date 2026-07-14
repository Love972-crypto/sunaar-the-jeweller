import { createMockCatalog } from "./mock-data";
import {
  ArihantIntegrationError,
  type CatalogData,
  type CatalogProvider,
  type ProviderName,
} from "./types";

type FallbackReason =
  | "unsupported_provider"
  | "configuration_missing"
  | "provider_unavailable"
  | "invalid_provider_payload";

export interface ProviderSelection {
  requestedProvider: ProviderName;
  provider: CatalogProvider;
  fallbackUsed: boolean;
  fallbackReason?: FallbackReason;
}

export class MockCatalogProvider implements CatalogProvider {
  readonly name = "mock" as const;

  async getCatalog(): Promise<CatalogData> {
    return createMockCatalog();
  }
}

interface HttpProviderConfig {
  baseUrl: string;
  catalogPath: string;
  apiKey: string;
  authHeader: string;
  authScheme: string;
  timeoutMs: number;
  assetHosts: string[];
  linkHosts: string[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.length > 0;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isNonNegativeNumber(value: unknown, maximum = 1_000_000_000): value is number {
  return isFiniteNumber(value) && value >= 0 && value <= maximum;
}

function isPositiveNumber(value: unknown, maximum = 1_000_000): value is number {
  return isFiniteNumber(value) && value > 0 && value <= maximum;
}

function isIsoDate(value: unknown): value is string {
  return isNonEmptyString(value) && Number.isFinite(Date.parse(value));
}

function isSlug(value: unknown): value is string {
  return isNonEmptyString(value) && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
}

function isStringArray(value: unknown, maximum = 100): value is string[] {
  return Array.isArray(value) && value.length <= maximum && value.every(isNonEmptyString);
}

function isAllowedUrl(value: unknown, allowedHosts: readonly string[]): value is string {
  if (!isNonEmptyString(value)) return false;
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      allowedHosts.includes(url.hostname.toLowerCase())
    );
  } catch {
    return false;
  }
}

const STOCK_STATUSES = new Set(["in_stock", "low_stock", "made_to_order", "out_of_stock"]);
const METALS = new Set(["Gold", "Silver", "Platinum"]);
const PURITIES = new Set(["14K", "18K", "22K", "24K", "950"]);
const METAL_COLOURS = new Set(["Yellow Gold", "Rose Gold", "White Gold", "Platinum"]);
const CATEGORIES = new Set(["Necklaces", "Earrings", "Rings", "Bangles", "Pendants", "Bridal Sets"]);
const GEMSTONE_TYPES = new Set(["natural", "lab_grown", "polki", "kundan"]);
const CERTIFICATE_TYPES = new Set(["BIS_HUID", "IGI", "GIA", "SGL"]);

function isNormalizedPrice(value: unknown): boolean {
  if (!isRecord(value) || value.currency !== "INR") return false;
  const moneyFields = ["metal", "making", "stones", "certification", "discount", "subtotal", "tax", "total"] as const;
  if (!moneyFields.every((field) => isNonNegativeNumber(value[field]))) return false;
  if (!isNonNegativeNumber(value.taxRate, 1) || !Number.isInteger(value.rateLockMinutes) || !isNonNegativeNumber(value.rateLockMinutes, 1_440) || !isIsoDate(value.calculatedAt)) return false;
  const expectedSubtotal = Number(value.metal) + Number(value.making) + Number(value.stones) + Number(value.certification) - Number(value.discount);
  const expectedTax = Math.round(Number(value.subtotal) * Number(value.taxRate));
  return Math.abs(Number(value.subtotal) - expectedSubtotal) <= 1 && Math.abs(Number(value.tax) - expectedTax) <= 1 && Math.abs(Number(value.total) - (Number(value.subtotal) + Number(value.tax))) <= 1;
}

function isNormalizedStore(value: unknown): boolean {
  return isRecord(value) && isNonEmptyString(value.storeId) && isNonEmptyString(value.storeName) && isNonEmptyString(value.city) && Number.isInteger(value.quantity) && isNonNegativeNumber(value.quantity, 100_000) && STOCK_STATUSES.has(String(value.status)) && isIsoDate(value.updatedAt);
}

function isNormalizedStock(value: unknown): boolean {
  if (!isRecord(value) || !STOCK_STATUSES.has(String(value.status)) || !Number.isInteger(value.totalQuantity) || !isNonNegativeNumber(value.totalQuantity, 100_000) || typeof value.madeToOrder !== "boolean" || !Number.isInteger(value.dispatchDays) || !isNonNegativeNumber(value.dispatchDays, 365) || !Array.isArray(value.stores) || !value.stores.every(isNormalizedStore)) return false;
  return value.stores.reduce((sum, store) => sum + Number((store as Record<string, unknown>).quantity), 0) === value.totalQuantity;
}

function isNormalizedProduct(value: unknown, assetHosts: readonly string[], linkHosts: readonly string[]): boolean {
  if (!isRecord(value) || !isRecord(value.collection)) return false;
  const imagesValid = Array.isArray(value.images) && value.images.length > 0 && value.images.length <= 20 && value.images.every((image) => isRecord(image) && isAllowedUrl(image.src, assetHosts) && isNonEmptyString(image.alt) && (image.width === undefined || (Number.isInteger(image.width) && isPositiveNumber(image.width, 10_000))) && (image.height === undefined || (Number.isInteger(image.height) && isPositiveNumber(image.height, 10_000))));
  const gemstonesValid = Array.isArray(value.gemstones) && value.gemstones.length <= 50 && value.gemstones.every((stone) => isRecord(stone) && isNonEmptyString(stone.name) && GEMSTONE_TYPES.has(String(stone.type)) && Number.isInteger(stone.count) && isNonNegativeNumber(stone.count, 100_000) && isNonNegativeNumber(stone.carat, 100_000));
  const certificatesValid = Array.isArray(value.certifications) && value.certifications.length <= 20 && value.certifications.every((certificate) => isRecord(certificate) && CERTIFICATE_TYPES.has(String(certificate.type)) && isNonEmptyString(certificate.number) && isNonEmptyString(certificate.issuer) && isNonEmptyString(certificate.label) && (certificate.verificationUrl === undefined || isAllowedUrl(certificate.verificationUrl, linkHosts)));

  return isNonEmptyString(value.id) && isNonEmptyString(value.sku) && isSlug(value.slug) && isNonEmptyString(value.name) && isNonEmptyString(value.tagline) && isNonEmptyString(value.description) && CATEGORIES.has(String(value.category)) && isSlug(value.collection.slug) && isNonEmptyString(value.collection.name) && isNormalizedPrice(value.price) && imagesValid && METALS.has(String(value.metal)) && PURITIES.has(String(value.purity)) && METAL_COLOURS.has(String(value.metalColour)) && isPositiveNumber(value.grossWeight, 100_000) && isPositiveNumber(value.netMetalWeight, 100_000) && Number(value.netMetalWeight) <= Number(value.grossWeight) && gemstonesValid && isNormalizedStock(value.stock) && certificatesValid && typeof value.featured === "boolean" && typeof value.customizable === "boolean" && isStringArray(value.tags) && isStringArray(value.craftsmanship) && isNonEmptyString(value.care);
}

function isNormalizedCollection(value: unknown, assetHosts: readonly string[]): boolean {
  return isRecord(value) && isNonEmptyString(value.id) && isSlug(value.slug) && isNonEmptyString(value.name) && isNonEmptyString(value.eyebrow) && isNonEmptyString(value.description) && isAllowedUrl(value.heroImage, assetHosts) && isNonEmptyString(value.heroImageAlt) && isStringArray(value.productSlugs);
}

function isNormalizedMetalRate(value: unknown): boolean {
  return isRecord(value) && METALS.has(String(value.metal)) && isNonEmptyString(value.purity) && isPositiveNumber(value.pricePerGram, 10_000_000) && value.currency === "INR" && isIsoDate(value.asOf) && isNonEmptyString(value.source) && typeof value.indicative === "boolean";
}

function unwrapCatalog(payload: unknown): unknown {
  if (!isRecord(payload)) {
    return payload;
  }

  if (isRecord(payload.data)) {
    return payload.data;
  }

  if (isRecord(payload.catalog)) {
    return payload.catalog;
  }

  return payload;
}

function parseCatalog(payload: unknown, assetHosts: readonly string[], linkHosts: readonly string[]): CatalogData {
  const candidate = unwrapCatalog(payload);

  if (
    !isRecord(candidate) ||
    !isNonEmptyString(candidate.version) ||
    !isNonEmptyString(candidate.generatedAt) ||
    !Array.isArray(candidate.products) ||
    !candidate.products.every((product) => isNormalizedProduct(product, assetHosts, linkHosts)) ||
    !Array.isArray(candidate.collections) ||
    !candidate.collections.every((collection) => isNormalizedCollection(collection, assetHosts)) ||
    !Array.isArray(candidate.metalRates) ||
    !candidate.metalRates.every(isNormalizedMetalRate) ||
    !isIsoDate(candidate.generatedAt)
  ) {
    throw new ArihantIntegrationError(
      "invalid_provider_payload",
      "Arihant returned a catalogue that does not match the normalized contract.",
    );
  }

  const products = candidate.products as Array<Record<string, unknown>>;
  const collections = candidate.collections as Array<Record<string, unknown>>;
  const unique = (values: string[]) => new Set(values).size === values.length;
  const productSlugs = products.map((product) => String(product.slug));
  const collectionSlugs = collections.map((collection) => String(collection.slug));
  const referencesValid = products.every((product) => collectionSlugs.includes(String((product.collection as Record<string, unknown>).slug))) && collections.every((collection) => (collection.productSlugs as string[]).every((slug) => productSlugs.includes(slug)));

  if (!unique(products.map((product) => String(product.id))) || !unique(products.map((product) => String(product.sku).toLowerCase())) || !unique(productSlugs) || !unique(collections.map((collection) => String(collection.id))) || !unique(collectionSlugs) || !referencesValid) {
    throw new ArihantIntegrationError("invalid_provider_payload", "Arihant catalogue identifiers or collection references were inconsistent.");
  }

  return candidate as unknown as CatalogData;
}

function joinUrl(baseUrl: string, path: string): string {
  return `${baseUrl.replace(/\/+$/, "")}/${path.replace(/^\/+/, "")}`;
}

export class HttpArihantProvider implements CatalogProvider {
  readonly name = "arihant" as const;

  constructor(private readonly config: HttpProviderConfig) {}

  async getCatalog(): Promise<CatalogData> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.config.timeoutMs);

    try {
      const headers = new Headers({ Accept: "application/json" });
      const credential = this.config.authScheme
        ? `${this.config.authScheme} ${this.config.apiKey}`
        : this.config.apiKey;
      headers.set(this.config.authHeader, credential);

      const response = await fetch(
        joinUrl(this.config.baseUrl, this.config.catalogPath),
        {
          method: "GET",
          headers,
          cache: "no-store",
          redirect: "error",
          signal: controller.signal,
        },
      );

      if (!response.ok) {
        throw new ArihantIntegrationError(
          "provider_unavailable",
          `Arihant catalogue request failed with HTTP ${response.status}.`,
        );
      }

      let payload: unknown;
      try {
        payload = await response.json();
      } catch (error) {
        throw new ArihantIntegrationError(
          "invalid_provider_payload",
          "Arihant catalogue response was not valid JSON.",
          { cause: error },
        );
      }

      return parseCatalog(payload, this.config.assetHosts, this.config.linkHosts);
    } catch (error) {
      if (error instanceof ArihantIntegrationError) {
        throw error;
      }

      throw new ArihantIntegrationError(
        "provider_unavailable",
        "Arihant could not be reached within the configured timeout.",
        { cause: error },
      );
    } finally {
      clearTimeout(timer);
    }
  }
}

function parseTimeout(value: string | undefined): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 250 || parsed > 30_000) {
    return 5_000;
  }
  return Math.round(parsed);
}

function isAllowedBaseUrl(value: string): boolean {
  try {
    const url = new URL(value);
    const isLocalDevelopment =
      process.env.NODE_ENV !== "production" &&
      (url.hostname === "localhost" || url.hostname === "127.0.0.1");
    const configuredHosts = process.env.ARIHANT_API_ALLOWED_HOSTS
      ?.split(",")
      .map((host) => host.trim().toLowerCase())
      .filter(Boolean);
    const matchesAllowlist = !configuredHosts?.length || configuredHosts.includes(url.hostname.toLowerCase());

    return !url.username && !url.password && matchesAllowlist && (url.protocol === "https:" || isLocalDevelopment);
  } catch {
    return false;
  }
}

function hostList(value: string | undefined, fallbackHost: string): string[] {
  const hosts = value
    ?.split(",")
    .map((host) => host.trim().toLowerCase())
    .filter((host) => /^[a-z0-9.-]+$/.test(host));
  return hosts?.length ? Array.from(new Set(hosts)) : [fallbackHost.toLowerCase()];
}

export function selectCatalogProvider(): ProviderSelection {
  const configured = process.env.ARIHANT_PROVIDER?.trim().toLowerCase() ?? "mock";
  const mockProvider = new MockCatalogProvider();

  if (configured === "" || configured === "mock") {
    return {
      requestedProvider: "mock",
      provider: mockProvider,
      fallbackUsed: false,
    };
  }

  if (configured !== "arihant" && configured !== "api") {
    return {
      requestedProvider: "mock",
      provider: mockProvider,
      fallbackUsed: true,
      fallbackReason: "unsupported_provider",
    };
  }

  const baseUrl = process.env.ARIHANT_API_BASE_URL?.trim();
  const apiKey = process.env.ARIHANT_API_KEY?.trim();

  if (!baseUrl || !apiKey || !isAllowedBaseUrl(baseUrl)) {
    return {
      requestedProvider: "arihant",
      provider: mockProvider,
      fallbackUsed: true,
      fallbackReason: "configuration_missing",
    };
  }

  return {
    requestedProvider: "arihant",
    provider: new HttpArihantProvider({
      baseUrl,
      apiKey,
      catalogPath: process.env.ARIHANT_CATALOG_PATH?.trim() || "/catalog",
      authHeader: process.env.ARIHANT_API_AUTH_HEADER?.trim() || "Authorization",
      authScheme: process.env.ARIHANT_API_AUTH_SCHEME?.trim() ?? "Bearer",
      timeoutMs: parseTimeout(process.env.ARIHANT_API_TIMEOUT_MS),
      assetHosts: hostList(process.env.ARIHANT_ASSET_ALLOWED_HOSTS, new URL(baseUrl).hostname),
      linkHosts: hostList(process.env.ARIHANT_LINK_ALLOWED_HOSTS, new URL(baseUrl).hostname),
    }),
    fallbackUsed: false,
  };
}
