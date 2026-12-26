import assert from "node:assert/strict";
import test from "node:test";
import { NextRequest } from "next/server";
import { apexOrigin, brandName, previousOrigin, publicUrl, sessionOrigin, siteUrl } from "../lib/brand";
import { domainDestination, rootLocation } from "../lib/domain-routing";
import { languageNames, languageTags, locales, preferredLocale } from "../lib/core";
import { languagePath } from "../lib/marketing/landing-paths";
import { GET as directory } from "../app/llms.txt/route";
import { videoEnabled } from "../lib/server/config";
import { landingIntents, landingPath } from "../lib/marketing/landings";
import { legalPages } from "../lib/marketing/legal";
import { moviePath } from "../lib/marketing/video-copy";
import { GET as root } from "../app/route";
import { proxy } from "../proxy";
import robots from "../app/robots";
import sitemap from "../app/sitemap";

test("Spain and Mexico have distinct language preferences, public URLs and browser suggestions", () => {
  for (const tag of ["es-ES", "ES_es", "es-Latn-ES", "es-ES-u-ca-gregory"]) assert.equal(preferredLocale(tag), "es-es");
  for (const tag of ["es", "es-MX", "es-419", "es-AR"]) assert.equal(preferredLocale(tag), "es");
  assert.equal(languageNames["es-es"], "Español (España)");
  assert.equal(languageNames.es, "Español (México)");
  assert.equal(languageTags["es-es"], "es-ES");
  assert.equal(languageTags.es, "es-MX");
  for (const locale of ["es-es", "es"] as const) {
    assert.equal(rootLocation("pawstory_locale=" + locale, "?ref=home"), "/" + locale + "?ref=home");
    const url = new URL("/de/pet-video-maker?offer=video&tier=premium&story=golden-butterfly#private", siteUrl);
    assert.equal(languagePath("de", locale, url), "/" + locale + "/pet-video-maker?offer=video&tier=premium&story=golden-butterfly");
    assert.equal(languagePath("de", locale, new URL("/de/legal/privacy", siteUrl)), "/" + locale + "/legal/privacy");
  }
});

test("production links always point at the verified www address and sessions stay host-bound", () => {
  assert.equal(brandName, "MyPawStory");
  assert.equal(siteUrl, "https://www.mypawstory.app");
  assert.equal(publicUrl("/en"), siteUrl + "/en");
  assert.equal(sessionOrigin(previousOrigin), previousOrigin);
  assert.equal(sessionOrigin(siteUrl), siteUrl);
  for (const other of [apexOrigin, "https://bad.invalid", previousOrigin + ".invalid", "https://preview.vercel.app"]) {
    assert.equal(sessionOrigin(other), siteUrl);
  }
  for (const path of ["//bad.invalid", "https://bad.invalid", "/\\bad.invalid", "/\t/bad.invalid"]) {
    assert.throws(() => publicUrl(path));
  }
});

test("public GET/HEAD redirects point straight to the localized destination, preserving the original query", () => {
  const query = "?utm_source=meta&fbclid=test&name=A%2BB%20C&key=%2F&key=one+two&next=https%3A%2F%2Fbad.invalid";
  const pages = ["/sitemap.xml", "/llms.txt", ...locales.flatMap(locale => [
    "/" + locale, moviePath(locale), ...landingIntents.map(intent => landingPath(locale, intent)),
    ...legalPages.map(page => "/" + locale + "/legal/" + page),
    "/" + locale + "/create",
  ])];
  for (const from of [previousOrigin, apexOrigin]) for (const method of ["GET", "HEAD"]) {
    for (const path of pages) {
      const req = new Request(from + path + query, { method });
      assert.equal(domainDestination(req), siteUrl + path + query);
      assert.equal(domainDestination(new Request(siteUrl + path)), null);
    }
  }
  assert.equal(rootLocation("pawstory_locale=it", query), "/en" + query);
  const request = new Request(previousOrigin + "/" + query, { headers: { cookie: "a=1; pawstory_locale=pt-br" } });
  assert.equal(root(request).headers.get("location"), "/pt-br" + query);
  assert.equal(domainDestination(request), siteUrl + "/pt-br" + query);
});

test("callbacks, private sessions, saved drafts, uploads, unavailable routes and unrelated hosts stay in place", () => {
  for (const path of ["/api/webhooks/stripe", "/api/orders/id/asset?download", "/en/recover", "/en/orders/id",
    "/en/admin", "/en/create?preview=x", "/en/pet-video-maker?resume=1", "/api/share/existing", "/fr/share/id",
    "/auth/callback", "/en/unknown", "/_next/static/file.js", "/robots.txt"]) {
    assert.equal(domainDestination(new Request(previousOrigin + path)), null);
  }
  for (const host of ["https://preview.vercel.app", "https://bad.invalid", "http://localhost:3000"]) {
    assert.equal(domainDestination(new Request(host + "/en")), null);
  }
  assert.equal(domainDestination(new Request(apexOrigin + "/en", { method: "POST" })), null);
  const preview = proxy(new NextRequest("https://preview.vercel.app/en"));
  assert.match(preview.headers.get("x-robots-tag") ?? "", /noindex/);
  const current = proxy(new NextRequest(siteUrl + "/en"));
  assert.equal(current.headers.get("location"), null);
  if (process.env.VERCEL_ENV !== "preview") assert.equal(current.headers.get("x-robots-tag"), null);
  const path = "/de/personalisierter-hunde-comic?utm_source=meta&fbclid=test";
  const old = proxy(new NextRequest(previousOrigin + path));
  if (process.env.VERCEL_ENV !== "preview") {
    assert.equal(old.status, 308);
    assert.equal(old.headers.get("location"), siteUrl + path);
  } else assert.equal(old.headers.get("location"), null);
});

test("robots matches private paths and leaves all localized pages and share art crawlable", () => {
  const rules = robots().rules;
  assert.ok(Array.isArray(rules));
  const blocked = rules[0].disallow as string[];
  function denies(path: string) {
    return blocked.some(pattern => pattern.endsWith("$") ? path === pattern.slice(0, -1) : path.startsWith(pattern));
  }
  assert.equal(sitemap().length, locales.length * 11);
  for (const { url } of sitemap()) {
    assert.equal(new URL(url).origin, siteUrl);
    assert.equal(denies(new URL(url).pathname), false, url);
  }
  for (const locale of locales) for (const segment of ["admin", "create", "orders", "recover", "comic", "checkout", "uploads"]) {
    for (const tail of ["", "/child", "?param=value"]) assert.ok(denies("/" + locale + "/" + segment + tail));
  }
  assert.ok(rules[0].allow?.includes("/api/share/"));
  assert.equal(denies("/video/milo-30.mp4"), false);
  for (const locale of locales) assert.equal(denies(`/video/milo-story-${locale}.mp4`), false);
});

test("language changes retain every localized topic and safe public choices", () => {
  for (const from of locales) for (const to of locales) for (const topic of landingIntents) {
    const url = new URL(landingPath(from, topic), siteUrl);
    assert.equal(languagePath(from, to, url), landingPath(to, topic));
  }
  for (const [input, expected] of [
    ["/en#pricing", "/de#pricing"], ["/en/legal/privacy", "/de/legal/privacy"],
    ["/en/recover#private", "/de/recover"], ["/en/create?preview=abc", "/de/create"],
    ["/en/create?theme=superhero&style=classic&tier=basic&secret=abc", "/de/create?theme=superhero&style=classic&tier=basic"],
    ["/en/create?theme=invalid&tier=unknown&style=other", "/de/create"],
    ["/en/pet-video-maker?resume=1", "/de/pet-video-maker"],
    ["/en/pet-video-maker?offer=video&tier=premium&story=golden-butterfly&secret=x#order=private",
      "/de/pet-video-maker?offer=video&tier=premium&story=golden-butterfly"],
    ["/en/pet-video-maker?offer=comic&tier=ultimate&story=heaven&theme=superhero", "/de/pet-video-maker?theme=superhero"],
  ]) assert.equal(languagePath("en", "de", new URL(input, siteUrl)), expected);
});

test("the machine-readable guide only links to canonical public pages", async () => {
  const response = directory();
  assert.match(response.headers.get("Content-Type") ?? "", /^text\/plain/);
  const links = [...(await response.text()).matchAll(/\]\(([^)]+)\)/g)].map(match => match[1].split("#")[0]);
  const listed = new Set(sitemap().map(entry => entry.url));
  for (const page of links) assert.ok(listed.has(page), page);
  for (const locale of locales) {
    assert.ok(links.includes(siteUrl + "/" + locale));
    assert.ok(links.includes(siteUrl + moviePath(locale)));
  }
});

test("only configured MyPawStory hosts can enable providers during the move", t => {
  const env = { ...process.env };
  t.after(() => { process.env = env; });
  process.env = { ...env, ENABLE_VIDEOS: "true", NEXT_PUBLIC_SUPABASE_URL: "https://db.invalid",
    SUPABASE_SERVICE_ROLE_KEY: "fixture", SESSION_SECRET: "x".repeat(43), FAL_KEY: "fixture" };
  for (const origin of [siteUrl, previousOrigin, apexOrigin]) {
    process.env.NEXT_PUBLIC_APP_URL = origin;
    assert.equal(videoEnabled(), true);
    assert.equal(publicUrl("/en"), siteUrl + "/en");
  }
  for (const invalid of ["", siteUrl + ".invalid", siteUrl + "/en", "https://preview.vercel.app", siteUrl + "@bad.invalid"]) {
    process.env.NEXT_PUBLIC_APP_URL = invalid;
    assert.equal(videoEnabled(), false);
  }
});
