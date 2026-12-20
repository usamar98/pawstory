// Reads the actual Next.js output by default. --live only issues public GET/HEAD
// requests against the two permitted production origins and never follows redirects.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import sharp from "sharp";
import { tsImport } from "tsx/esm/api";

const { brandName, previousOrigin, productionOrigin } = await tsImport("../lib/brand.ts", import.meta.url);
const live = process.argv.includes("--live");
const host = process.argv.includes("--apex") ? productionOrigin : previousOrigin;
const languages = ["en", "de-DE", "fr-FR", "pt-BR", "es-MX"];
const locales = ["en", "de", "fr", "pt-br", "es"];
const rows = [
  locales.map(() => ""), locales.map(() => "pet-video-maker"),
  ["personalized-cat-comic", "personalisierter-katzen-comic", "bd-personnalisee-chat", "presente-para-quem-ama-gatos", "comic-personalizado-mascota"],
  ["personalized-dog-comic", "personalisierter-hunde-comic", "bd-personnalisee-chien", "quadrinhos-personalizados-pet", "regalo-personalizado-perros"],
  ["pet-memorial-book", "erinnerungsbuch-haustier", "livre-souvenir-animal", "livro-de-memorias-do-pet", "libro-recuerdos-mascota"],
  ["pet-superhero", "haustier-superheld-comic", "bd-animal-super-heros", "quadrinho-pet-super-heroi", "comic-superheroe-mascota"],
  ...["privacy", "terms", "refunds", "cookies", "contact"].map(page => locales.map(() => "legal/" + page)),
];
const paths = rows.map(row => row.map((suffix, i) => "/" + locales[i] + (suffix ? "/" + suffix : "")));
const output = ".next/server/app";
const oldBrand = /\bPaw[ ._-]?Story\b(?![-_:.](?:session|consent|order|locale|admin|video|next|attribution|cookie))|MyMyPawStory|https?:\/\/(?:www\.)?(?:pawstory\.(?:app|com|example)|mypawstory\.com)\b/i;
function checkNames(text, path) {
  // While staged, allow the exact active origin in links, never the old display name.
  const copy = host === previousOrigin ? text.replaceAll(previousOrigin + "/", "/") : text;
  assert.equal(oldBrand.exec(copy)?.[0], undefined, "Unexpected branding on " + path);
  if (host === productionOrigin) assert.ok(!text.includes(previousOrigin), "Old URL on " + path);
}
async function request(path, status = 200, options = {}) {
  assert.ok(path.startsWith("/") && !path.startsWith("//"));
  for (let attempt = 0; ; attempt++) {
    let response;
    try {
      response = await fetch(host + path, { redirect: "manual", signal: AbortSignal.timeout(25000), ...options });
    } catch (error) {
      // A stale keep-alive connection can close mid-crawl. Retry only failed reads.
      if (attempt >= 2 || !["ECONNRESET", "UND_ERR_SOCKET"].includes(error.cause?.code)) throw error;
      await new Promise(resolve => setTimeout(resolve, (attempt + 1) * 500));
      continue;
    }
    assert.equal(response.status, status, path + " returned " + response.status);
    return response;
  }
}
async function body(path) {
  const isFile = ["/sitemap.xml", "/robots.txt"].includes(path);
  if (!live) return readFile(output + path + (isFile ? ".body" : ".html"), "utf8");
  const response = await request(path);
  if (!isFile) assert.doesNotMatch(response.headers.get("x-robots-tag") ?? "", /noindex/i);
  else if (path.endsWith(".txt")) assert.match(response.headers.get("content-type"), /^text\/plain/);
  return response.text();
}
function tags(html, pattern) {
  return [...html.matchAll(pattern)].map(([tag]) => Object.fromEntries(
    [...tag.matchAll(/([\w:-]+)="([^"]*)"/g)].map(([,key,value]) => [key.toLowerCase(), value])
  ));
}
function one(items, key) {
  assert.equal(items.length, 1, key + " count " + items.length);
  assert.ok(items[0], key);
  return items[0];
}
const sitemap = await body("/sitemap.xml");
const robots = await body("/robots.txt");
checkNames(sitemap + robots, "crawler files");
assert.ok(robots.includes("Sitemap: " + host + "/sitemap.xml"));
for (const [,loc] of sitemap.matchAll(/<(?:loc|image:loc|video:content_loc|video:thumbnail_loc)>([^<]+)/g)) {
  assert.equal(new URL(loc).origin, host);
}
const xmlPages = new Map([...sitemap.matchAll(/<url>\s*<loc>([^<]+)<\/loc>([\s\S]*?)<\/url>/g)].map(([,loc,xml]) => [loc,xml]));
assert.equal(xmlPages.size, 55);
assert.equal((sitemap.match(/<loc>/g) ?? []).length, 55);
assert.equal((sitemap.match(/<video:duration>30<\/video:duration>/g) ?? []).length, 5);
const social = new Set();
const alternateMap = entries => Object.fromEntries(entries.map(t => [t.hreflang, t.href]));
for (const row of paths) {
  const expected = Object.fromEntries(languages.map((lang, i) => [lang, host + row[i]]));
  expected["x-default"] = host + row[0];
  await Promise.all(row.map(async (path, i) => {
    const url = host + path;
    const html = await body(path);
    checkNames(html, path);
    const xml = xmlPages.get(url);
    assert.ok(xml, path);
    assert.equal(one(tags(html, /<html [^>]*>/gi), path + " html").lang, languages[i], path);
    const links = tags(html, /<link [^>]*>/g);
    const metadata = tags(html, /<meta [^>]*>/g);
    const values = key => metadata.filter(t => t.property === key || t.name === key).map(t => t.content);
    const meta = key => one(values(key), path + " " + key);
    assert.equal(one(links.filter(t => t.rel === "canonical"), path + " canonical").href, url);
    for (const list of [links.filter(t => t.hreflang), tags(xml, /<xhtml:link [^>]+>/g)]) {
      assert.equal(list.length, 6, path);
      assert.deepEqual(alternateMap(list), expected, path);
    }
    const title = one([...html.matchAll(/<title>([^<]+)<\/title>/g)].map(m => m[1]), path + " title");
    assert.equal(title.split(brandName).length, 2);
    if (path === "/en") assert.equal(title, "Personalized Pet Comics &amp; AI Pet Videos | MyPawStory");
    assert.doesNotMatch(values("robots").join(" "), /noindex/);
    assert.equal(meta("og:site_name"), brandName);
    assert.equal(meta("og:type"), "website");
    assert.equal(meta("og:url"), url);
    assert.equal(meta("og:locale"), ["en_US", "de_DE", "fr_FR", "pt_BR", "es_MX"][i]);
    assert.equal(values("og:locale:alternate").length, 4);
    assert.equal(meta("twitter:card"), "summary_large_image");
    for (const prefix of ["og", "twitter"]) {
      assert.equal(meta(prefix + ":title"), title);
      assert.equal(meta(prefix + ":description"), meta("description"));
      assert.ok(meta(prefix + ":image:alt").includes(brandName));
      assert.equal(meta(prefix + ":image"), meta("og:image"));
    }
    const image = new URL(meta("og:image"));
    assert.equal(image.origin, host);
    social.add(image.pathname);
    const data = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>(.*?)<\/script>/gs)].map(m => JSON.parse(m[1]));
    assert.ok(data.length);
    for (const entity of data) for (const [,link] of JSON.stringify(entity).matchAll(/"(https?:[^"]+)"/g)) {
      assert.ok(link === "https://schema.org" || link.startsWith(host + "/"), path);
    }
    if (row === paths[0]) {
      const web = data.find(item => item["@type"] === "WebSite");
      const org = data.find(item => item["@type"] === "Organization");
      assert.equal(web.name, brandName);
      assert.equal(web.url, host + "/");
      assert.equal(web.publisher["@id"], org["@id"]);
      assert.equal(org.name, brandName);
    } else {
      assert.equal(data.find(item => item["@type"] === "BreadcrumbList").itemListElement.at(-1).item, url);
    }
    if (row === paths[1]) {
      const movie = data.find(item => item["@type"] === "WebApplication").video;
      assert.equal(movie.duration, "PT30S");
      assert.equal(movie.contentUrl, host + "/video/milo-30.mp4");
      assert.ok(xml.includes(movie.contentUrl));
    }
  }));
}
assert.equal(social.size, 11);
for (const path of social) {
  assert.match(path, /^\/art\/[a-z-]+\.jpg$/);
  const local = await readFile("public" + path);
  const { width, height } = await sharp(local).metadata();
  assert.deepEqual([width,height], [1200,630]);
  if (live) {
    const response = await request(path);
    assert.match(response.headers.get("content-type"), /^image\/jpeg/);
    assert.ok(local.equals(Buffer.from(await response.arrayBuffer())), path);
  }
}
for (const locale of locales) {
  for (const suffix of ["create","recover"]) {
    const path = "/" + locale + "/" + suffix;
    const html = live ? await (await request(path)).text() : await body(path);
    assert.match(html, /<meta name="robots" content="noindex/);
    checkNames(html, path);
  }
}
console.log(host, "55 public pages, reciprocal alternates, JSON-LD, robots, 10 private pages and 11 social images passed");
if (live) {
  for (const [cookie, target] of [["","en"],["pawstory_locale=de","de"]]) {
    const root = await request("/?utm_source=meta", 307, { headers: { cookie } });
    assert.equal(new URL(root.headers.get("location"),host).href, host + "/" + target + "?utm_source=meta");
  }
  for (const path of ["/en/does-not-exist", "/en/legal/does-not-exist", "/de/personalized-cat-comic", "/zz"]) {
    await (await request(path, 404)).text();
  }
  for (const path of ["/en/create?theme=superhero", "/en/create?style=watercolor", "/de/personalisierter-hunde-comic?utm_source=meta&fbclid=test"]) {
    const response = await request(path);
    const html = await response.text();
    if (path.startsWith("/de")) assert.ok(html.includes('rel="canonical" href="' + host + path.split("?")[0] + '"'));
  }
  for (const file of ["/art/publisher.png", "/art/milo-movie.webp", "/video/milo-30.mp4"]) {
    const response = await request(file, 200, { method: "HEAD" });
    assert.match(response.headers.get("content-type"), /^(image|video)\//);
  }
  const home = await body("/en");
  for (const id of ["examples", "pricing", "how-it-works"]) assert.ok(home.includes('id="' + id + '"'));
  console.log("Live root language, campaign, assets and 404 checks passed. Unavailable English plans:",
    (home.match(/class="ps-plan-unavailable"/g) ?? []).length);
}
