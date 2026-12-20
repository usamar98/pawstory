import assert from "node:assert/strict";
import test from "node:test";
import { NextRequest } from "next/server";
import { brandName, previousOrigin, productionOrigin, publicOrigin, publicUrl, sessionOrigin, siteUrl, wwwOrigin } from "../lib/brand";
import { domainDestination, rootLocation } from "../lib/domain-routing";
import { locales } from "../lib/core";
import { landingIntents, landingPath } from "../lib/marketing/landings";
import { legalPages } from "../lib/marketing/legal";
import { moviePath } from "../lib/marketing/video-copy";
import { GET as root } from "../app/route";
import { proxy } from "../proxy";
import robots from "../app/robots";
import sitemap from "../app/sitemap";

test("the brand is fixed and the domain switch requires both explicit settings", () => {
  assert.equal(brandName, "MyPawStory");
  for (const bad of [undefined, "", "http://mypawstory.app", productionOrigin + ".invalid",
    productionOrigin + "@bad.invalid", productionOrigin + "/de", wwwOrigin, "https://preview.vercel.app", "http://localhost:3000"]) {
    assert.equal(publicOrigin(bad, true), previousOrigin);
  }
  assert.equal(publicOrigin(productionOrigin, false), previousOrigin);
  assert.equal(publicOrigin(productionOrigin + "/", true), productionOrigin);
  assert.equal(sessionOrigin("https://bad.invalid", productionOrigin), productionOrigin);
  assert.equal(sessionOrigin(previousOrigin, productionOrigin), previousOrigin);
  assert.equal(sessionOrigin(productionOrigin, previousOrigin), previousOrigin);
  for (const path of ["//bad.invalid", "https://bad.invalid", "/\\bad.invalid", "/\t/bad.invalid"]) {
    assert.throws(() => publicUrl(path));
  }
});

test("public GET/HEAD redirects point straight to the localized destination, preserving the original query", () => {
  const query = "?utm_source=meta&fbclid=test&name=A%2BB%20C&key=%2F&key=one+two&next=https%3A%2F%2Fbad.invalid";
  const pages = locales.flatMap(locale => [
    "/" + locale, moviePath(locale), ...landingIntents.map(intent => landingPath(locale, intent)),
    ...legalPages.map(page => "/" + locale + "/legal/" + page),
    "/" + locale + "/create",
  ]);
  for (const from of [previousOrigin, wwwOrigin]) for (const method of ["GET", "HEAD"]) {
    for (const path of pages) {
      const req = new Request(from + path + query, { method });
      assert.equal(domainDestination(req, previousOrigin), null);
      assert.equal(domainDestination(req, productionOrigin), productionOrigin + path + query);
      assert.equal(domainDestination(new Request(productionOrigin + path), productionOrigin), null);
    }
  }
  assert.equal(rootLocation("pawstory_locale=it", query), "/en" + query);
  const request = new Request(previousOrigin + "/" + query, { headers: { cookie: "a=1; pawstory_locale=pt-br" } });
  assert.equal(root(request).headers.get("location"), "/pt-br" + query);
  assert.equal(domainDestination(request, productionOrigin), productionOrigin + "/pt-br" + query);
});

test("callbacks, private sessions, saved drafts, uploads, unavailable routes and unrelated hosts stay in place", () => {
  for (const path of ["/api/webhooks/stripe", "/api/orders/id/asset?download", "/en/recover", "/en/orders/id",
    "/en/admin", "/en/create?preview=x", "/en/pet-video-maker?resume=1", "/api/share/existing", "/fr/share/id",
    "/auth/callback", "/en/unknown", "/_next/static/file.js", "/robots.txt"]) {
    assert.equal(domainDestination(new Request(previousOrigin + path), productionOrigin), null);
  }
  for (const host of ["https://preview.vercel.app", "https://bad.invalid", "http://localhost:3000"]) {
    assert.equal(domainDestination(new Request(host + "/en"), productionOrigin), null);
  }
  assert.equal(domainDestination(new Request(wwwOrigin + "/en", { method: "POST" }), productionOrigin), null);
  const preview = proxy(new NextRequest("https://preview.vercel.app/en"));
  assert.match(preview.headers.get("x-robots-tag") ?? "", /noindex/);
  const current = proxy(new NextRequest(siteUrl + "/en"));
  assert.equal(current.headers.get("location"), null);
  if (process.env.VERCEL_ENV !== "preview") assert.equal(current.headers.get("x-robots-tag"), null);
  const path = "/de/personalisierter-hunde-comic?utm_source=meta&fbclid=test";
  const old = proxy(new NextRequest(previousOrigin + path));
  if (siteUrl === productionOrigin && process.env.VERCEL_ENV !== "preview") {
    assert.equal(old.status, 308);
    assert.equal(old.headers.get("location"), productionOrigin + path);
  } else assert.equal(old.headers.get("location"), null);
});

test("robots matches private paths and leaves all 55 localized pages and share art crawlable", () => {
  const rules = robots().rules;
  assert.ok(Array.isArray(rules));
  const blocked = rules[0].disallow as string[];
  function denies(path: string) {
    return blocked.some(pattern => pattern.endsWith("$") ? path === pattern.slice(0, -1) : path.startsWith(pattern));
  }
  assert.equal(sitemap().length, 55);
  for (const { url } of sitemap()) {
    assert.equal(new URL(url).origin, siteUrl);
    assert.equal(denies(new URL(url).pathname), false, url);
  }
  for (const locale of locales) for (const segment of ["admin", "create", "orders", "recover", "comic", "checkout", "uploads"]) {
    for (const tail of ["", "/child", "?param=value"]) assert.ok(denies("/" + locale + "/" + segment + tail));
  }
  assert.ok(rules[0].allow?.includes("/api/share/"));
  assert.equal(denies("/video/milo-30.mp4"), false);
});
