import { getCatalog } from "@/lib/arihant";

export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  try {
    const catalog = await getCatalog();
    const degraded =
      catalog.integration.requestedProvider === "arihant" &&
      catalog.integration.resolvedProvider === "mock";

    return Response.json(
      {
        status: degraded ? "degraded" : "ok",
        service: "sunaar-storefront",
        timestamp: new Date().toISOString(),
        mockMode: catalog.integration.isMock,
        integration: catalog.integration,
        catalog: {
          version: catalog.version,
          productCount: catalog.products.length,
          collectionCount: catalog.collections.length,
          metalRateAsOf: catalog.metalRates[0]?.asOf ?? null,
        },
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
          "X-Arihant-Provider": catalog.integration.resolvedProvider,
        },
      },
    );
  } catch {
    return Response.json(
      {
        status: "unavailable",
        service: "sunaar-storefront",
        timestamp: new Date().toISOString(),
        mockMode: true,
      },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
