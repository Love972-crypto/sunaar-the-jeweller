import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

const templateRoot = new URL("../", import.meta.url);

async function request(path = "/", init = {}) {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}-${Math.random()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request(`https://sunaar.example${path}`, {
      ...init,
      headers: { accept: "text/html", host: "sunaar.example", ...(init.headers ?? {}) },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );
}

test("server-renders the Sunaar storefront", async () => {
  const response = await request();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<title>Sunaar — The Jeweller<\/title>/i);
  assert.match(html, /Gold, shaped/);
  assert.match(html, /The house of Sunaar/);
  assert.match(html, /Arihant sync preview/);
  assert.match(html, /Arihant verification required/);
  assert.match(html, /og\.png/);
  assert.doesNotMatch(html, /codex-preview|Your site is taking shape|react-loading-skeleton/i);
});

test("rejects malformed appointment requests and accepts a valid preview request", async () => {
  const malformed = await request("/api/appointments", {
    method: "POST",
    headers: { accept: "application/json", "content-type": "application/json", origin: "https://sunaar.example" },
    body: "null",
  });
  assert.equal(malformed.status, 400);

  const tomorrow = new Date(Date.now() + 24 * 60 * 60_000).toISOString().slice(0, 10);
  const invalidPhone = await request("/api/appointments", {
    method: "POST",
    headers: { accept: "application/json", "content-type": "application/json", origin: "https://sunaar.example" },
    body: JSON.stringify({
      format: "showroom",
      name: "Preview Guest",
      phone: "--------",
      email: "",
      city: "Delhi",
      interest: "bridal",
      preferredDate: tomorrow,
      preferredTime: "10:30-12:30",
      message: "",
      contactConsent: "yes",
    }),
  });
  assert.equal(invalidPhone.status, 422);

  const valid = await request("/api/appointments", {
    method: "POST",
    headers: { accept: "application/json", "content-type": "application/json", origin: "https://sunaar.example" },
    body: JSON.stringify({
      format: "video",
      name: "Preview Guest",
      phone: "+91 98765 43210",
      email: "guest@example.com",
      city: "Delhi",
      interest: "bridal",
      preferredDate: tomorrow,
      preferredTime: "10:30-12:30",
      message: "Show me the wedding edit",
      contactConsent: "yes",
    }),
  });
  assert.equal(valid.status, 202);
  assert.deepEqual(await valid.json(), { ok: true, mode: "demo" });
});

test("returns a real 404 for unknown catalogue routes", async () => {
  const response = await request("/products/does-not-exist");
  assert.equal(response.status, 404);
});

test("serves a normalized mock catalogue", async () => {
  const response = await request("/api/catalog", {
    headers: { accept: "application/json" },
  });
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^application\/json\b/i);

  const body = await response.json();
  assert.equal(body.ok, true);
  assert.equal(body.mockMode, true);
  assert.ok(body.data.products.length >= 6);
  assert.ok(body.data.collections.length >= 3);
});

test("removes the disposable starter and ships social assets", async () => {
  const [page, layout, packageJson] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/layout.tsx", import.meta.url), "utf8"),
    readFile(new URL("../package.json", import.meta.url), "utf8"),
  ]);

  assert.match(page, /HomeEditorial/);
  assert.match(layout, /generateMetadata/);
  assert.match(layout, /socialImage/);
  assert.doesNotMatch(packageJson, /react-loading-skeleton|site-creator-vinext-starter/);

  await Promise.all([
    access(new URL("../public/og.png", import.meta.url)),
    access(new URL("../public/favicon.png", import.meta.url)),
  ]);
  await assert.rejects(access(new URL("../app/_sites-preview/SkeletonPreview.tsx", import.meta.url)));
  await assert.rejects(access(new URL("../app/_sites-preview/preview.css", import.meta.url)));
  await assert.rejects(access(new URL("public/_sites-preview", templateRoot)));
});
