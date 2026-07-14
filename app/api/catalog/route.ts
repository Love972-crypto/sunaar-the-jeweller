import { getCatalog } from "@/lib/arihant";

export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<Response> {
  try {
    const catalog = await getCatalog();
    const url = new URL(request.url);
    const collection = url.searchParams.get("collection")?.trim().toLowerCase();
    const featuredOnly = url.searchParams.get("featured") === "true";
    const collectionProductSlugs = collection
      ? new Set(
          catalog.collections.find((item) => item.slug.toLowerCase() === collection)
            ?.productSlugs ?? [],
        )
      : null;

    const products = catalog.products.filter((product) => {
      const matchesCollection = collectionProductSlugs
        ? collectionProductSlugs.has(product.slug)
        : true;
      const matchesFeatured = featuredOnly ? product.featured : true;
      return matchesCollection && matchesFeatured;
    });

    return Response.json(
      {
        ok: true,
        mockMode: catalog.integration.isMock,
        integration: catalog.integration,
        data: {
          version: catalog.version,
          generatedAt: catalog.generatedAt,
          metalRates: catalog.metalRates,
          collections: catalog.collections,
          products,
          count: products.length,
        },
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
          "X-Arihant-Provider": catalog.integration.resolvedProvider,
          "X-Arihant-Mock-Mode": String(catalog.integration.isMock),
        },
      },
    );
  } catch {
    return Response.json(
      {
        ok: false,
        mockMode: true,
        error: {
          code: "catalog_unavailable",
          message: "The jewellery catalogue is temporarily unavailable.",
        },
      },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
