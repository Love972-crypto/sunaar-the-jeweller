import { cache } from "react";
import { MockCatalogProvider, selectCatalogProvider } from "./provider";
import {
  ArihantIntegrationError,
  type Catalog,
  type Collection,
  type Product,
} from "./types";

export * from "./types";

function integrationReason(error: unknown) {
  if (error instanceof ArihantIntegrationError) {
    return error.code;
  }
  return "provider_unavailable" as const;
}

/**
 * Returns one stable, storefront-ready contract in both mock and Arihant modes.
 * When live configuration is missing or the upstream request fails, mock data
 * is returned with an explicit integration marker instead of breaking pages.
 */
const getCatalogForRequest = cache(async (): Promise<Catalog> => {
  const selection = selectCatalogProvider();

  try {
    const data = await selection.provider.getCatalog();
    const fetchedAt = new Date().toISOString();

    return {
      ...data,
      integration: {
        requestedProvider: selection.requestedProvider,
        resolvedProvider: selection.provider.name,
        isMock: selection.provider.name === "mock",
        fallbackUsed: selection.fallbackUsed,
        fallbackReason: selection.fallbackReason,
        fetchedAt,
      },
    };
  } catch (error) {
    if (selection.provider.name === "mock") {
      throw error;
    }

    const data = await new MockCatalogProvider().getCatalog();
    return {
      ...data,
      integration: {
        requestedProvider: selection.requestedProvider,
        resolvedProvider: "mock",
        isMock: true,
        fallbackUsed: true,
        fallbackReason: integrationReason(error),
        fetchedAt: new Date().toISOString(),
      },
    };
  }
});

export async function getCatalog(): Promise<Catalog> {
  return getCatalogForRequest();
}

/** Accepts a product id, SKU, or slug. */
export async function getProduct(identifier: string): Promise<Product | null> {
  const normalized = identifier.trim().toLowerCase();
  if (!normalized) {
    return null;
  }

  const catalog = await getCatalog();
  return (
    catalog.products.find(
      (product) =>
        product.id.toLowerCase() === normalized ||
        product.sku.toLowerCase() === normalized ||
        product.slug.toLowerCase() === normalized,
    ) ?? null
  );
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  const normalized = slug.trim().toLowerCase();
  if (!normalized) {
    return null;
  }

  const catalog = await getCatalog();
  return (
    catalog.products.find((product) => product.slug.toLowerCase() === normalized) ??
    null
  );
}

export async function getFeaturedProducts(): Promise<Product[]> {
  const catalog = await getCatalog();
  return catalog.products.filter((product) => product.featured);
}

export async function getCollections(): Promise<Collection[]> {
  const catalog = await getCatalog();
  return catalog.collections;
}

export async function getCollectionBySlug(
  slug: string,
): Promise<Collection | null> {
  const normalized = slug.trim().toLowerCase();
  if (!normalized) {
    return null;
  }

  const catalog = await getCatalog();
  return (
    catalog.collections.find(
      (collection) => collection.slug.toLowerCase() === normalized,
    ) ?? null
  );
}

export async function getCollectionProducts(slug: string): Promise<Product[]> {
  const normalized = slug.trim().toLowerCase();
  if (!normalized) {
    return [];
  }

  const catalog = await getCatalog();
  const collection = catalog.collections.find(
    (item) => item.slug.toLowerCase() === normalized,
  );
  if (!collection) {
    return [];
  }

  const included = new Set(collection.productSlugs);
  return catalog.products.filter((product) => included.has(product.slug));
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export const formatCurrency = formatINR;
export const formatPrice = formatINR;

export type JewelleryProduct = Product;
