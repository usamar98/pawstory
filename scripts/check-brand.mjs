// Reads the actual Next.js output by default. --live only issues public GET/HEAD
// requests against the verified MyPawStory origins and never follows redirects.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import sharp from "sharp";
import { tsImport } from "tsx/esm/api";
import { expectedPixel } from "./check-pixel.mjs";

const { brandName, previousOrigin, apexOrigin, siteUrl: host } = await tsImport("../lib/brand.ts", import.meta.url);
const { comicIntent, comicPath, offerPath } = await tsImport("../lib/marketing/landing-paths.ts", import.meta.url);
// PowerShell can strip npm's standalone -- separator. npm then receives
// --live as a config flag instead of forwarding it to this process.
const live = process.argv.includes("--live") ||
  (process.env.npm_lifecycle_event === "test:brand" && process.env.npm_config_live === "true");
const languages = ["en", "de-DE", "fr-FR", "pt-BR", "es-MX", "es-ES"];
const locales = ["en", "de", "fr", "pt-br", "es", "es-es"];
const mediaLocale = locale => locale === "es-es" ? "es" : locale;
const rows = [
  locales.map(() => ""), locales.map(() => "pet-video-maker"),
  ["personalized-cat-comic", "personalisierter-katzen-comic", "bd-personnalisee-chat", "presente-para-quem-ama-gatos", "comic-personalizado-mascota", "comic-personalizado-gato"],
  ["personalized-dog-comic", "personalisierter-hunde-comic", "bd-personnalisee-chien", "quadrinhos-personalizados-pet", "regalo-personalizado-perros", "regalo-personalizado-perro"],
  ["pet-memorial-book", "erinnerungsbuch-haustier", "livre-souvenir-animal", "livro-de-memorias-do-pet", "libro-recuerdos-mascota", "libro-de-recuerdos-mascota"],
  ["pet-superhero", "haustier-superheld-comic", "bd-animal-super-heros", "quadrinho-pet-super-heroi", "comic-superheroe-mascota", "comic-mascota-superheroe"],
  ...["privacy", "terms", "refunds", "cookies", "contact"].map(page => locales.map(() => "legal/" + page)),
];
const paths = rows.map(row => row.map((suffix, i) => "/" + locales[i] + (suffix ? "/" + suffix : "")));
const output = ".next/server/app";
const source = live ? "Live site " + host : "Local build " + output;
console.log("Checking " + source);
const oldBrand = /\bPaw[ ._-]?Story\b(?![-_:.](?:session|consent|order|locale|admin|video|next|attribution|cookie))|MyMyPawStory|https?:\/\/(?:www\.)?(?:pawstory\.(?:app|com|example)|mypawstory\.com)\b/i;
function checkNames(text, path) {
  assert.equal(oldBrand.exec(text)?.[0], undefined, "Unexpected branding on " + path);
  for (const alias of [previousOrigin, apexOrigin]) assert.ok(!text.includes(alias), "Alias URL on " + path);
}
async function request(path, status = 200, options = {}, origin = host) {
  assert.ok([host, previousOrigin, apexOrigin].includes(origin));
  assert.ok(path.startsWith("/") && !path.startsWith("//"));
  for (let attempt = 0; ; attempt++) {
    let response;
    try {
      response = await fetch(origin + path, { redirect: "manual", signal: AbortSignal.timeout(25000), ...options });
    } catch (error) {
      // A stale keep-alive connection can close mid-crawl. Retry only failed reads.
      if (attempt >= 2 || (error.name !== "TimeoutError" && !["ECONNRESET", "UND_ERR_SOCKET", "UND_ERR_CONNECT_TIMEOUT"].includes(error.cause?.code))) throw error;
      await new Promise(resolve => setTimeout(resolve, (attempt + 1) * 500));
      continue;
    }
    assert.equal(response.status, status, path + " returned " + response.status);
    return response;
  }
}
async function body(path) {
  const isFile = ["/sitemap.xml", "/robots.txt", "/llms.txt"].includes(path);
  if (!live) return readFile(output + path + (isFile ? ".body" : ".html"), "utf8");
  const response = await request(path);
  assert.doesNotMatch(response.headers.get("x-robots-tag") ?? "", /noindex/i, path);
  if (path.endsWith(".xml")) assert.match(response.headers.get("content-type"), /xml/);
  if (path.endsWith(".txt")) assert.match(response.headers.get("content-type"), /^text\/plain/);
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
let pixelId;
function checkCreatorLinks(html, path, locale) {
  const head = html.split("</head>")[0];
  const script = head.match(/<script id="mypawstory-meta-pixel">([\s\S]*?)<\/script>/)?.[1];
  const id = script?.match(/fbq\('init', '(\d+)'\)/)?.[1] ?? "";
  if (live) assert.equal(id, expectedPixel, "Missing or incorrect production Meta Pixel on " + path);
  pixelId ??= id;
  assert.equal(id, pixelId, "Inconsistent Meta Pixel on " + path);
  assert.equal(html.split('id="mypawstory-meta-pixel"').length - 1, id ? 1 : 0, path);
  assert.equal(html.includes(`<noscript><img src="/api/meta/pageview?locale=${locale}"`), Boolean(id), path);
  if (id) {
    assert.equal(script.split("fbq('init',").length - 1, 1, "Duplicate Meta Pixel on " + path);
    assert.ok(script.includes("fbq('track', event, data, {eventID: eventID})"), path);
    assert.ok(script.includes("fbq('trackCustom', event, data, {eventID: eventID})"), path);
  }
  const header = html.match(/<header\b[^>]*>[\s\S]*?<\/header>/)?.[0] ?? "";
  const links = tags(header, /<a [^>]*>/g);
  const intent = comicIntent(locale, path);
  if (intent) {
    const entries = tags(html, /<a [^>]*>/g).map(a => a.href?.replaceAll("&amp;", "&"))
      .filter(href => href?.startsWith(`/${locale}/create`));
    assert.ok(entries.length >= 3, path + " header, cover and final links");
    for (const entry of entries) {
      const tier = new URL(entry, host).searchParams.get("tier");
      assert.ok(tier === null || ["basic", "premium", "ultimate"].includes(tier));
      const offer = new URL(entry, host).searchParams.get("offer");
      assert.ok(!offer || ["comic", "bundle", "premium"].includes(offer));
      assert.equal(entry, offer ? offerPath(locale, offer, intent) : comicPath(locale, intent, tier), path + " story or package mismatched");
    }
  }
  const moviesOnly = path === "/"+locale || path === "/"+locale+"/pet-video-maker";
  if (moviesOnly) assert.equal(links.some(link => link.href?.includes("/create")), false);
  for (const tool of moviesOnly ? ["pet-video-maker"] : ["pet-video-maker", "create"]) {
    const href = `/${locale}/${tool}`;
    const link = one(links.filter(link => link.href?.split("?")[0] === href), path + " header " + tool);
    assert.match(link.class ?? "", /\bsite-button\b/, path + " header " + tool);
  }
}
const sitemap = await body("/sitemap.xml");
const robots = await body("/robots.txt");
const guide = await body("/llms.txt");
checkNames(sitemap + robots + guide, "crawler files");
assert.ok(robots.includes("Sitemap: " + host + "/sitemap.xml"));
const icons = [
  ["/favicon.ico", "icon", "image/x-icon", "16x16 32x32 48x48"],
  ["/icon.png", "icon", "image/png", "96x96"],
  ["/favicon.svg", "icon", "image/svg+xml", "any"],
  ["/apple-touch-icon.png", "apple-touch-icon", "image/png", "180x180"],
];
for (const [path, , type, sizes] of icons) {
  const file = await readFile("public" + path);
  if (type === "image/png") {
    const { width, height } = await sharp(file).metadata();
    assert.equal(`${width}x${height}`, sizes, path);
  }
  if (live) {
    const response = await request(path);
    const mime = response.headers.get("content-type")?.split(";")[0];
    assert.equal(mime === "image/vnd.microsoft.icon" ? "image/x-icon" : mime, type, path);
    assert.doesNotMatch(response.headers.get("x-robots-tag") ?? "", /noindex/i, path);
    if (type === "image/svg+xml") {
      assert.equal((await response.text()).replaceAll("\r\n", "\n"), file.toString().replaceAll("\r\n", "\n"), path);
    } else {
      assert.ok(file.equals(Buffer.from(await response.arrayBuffer())), path);
    }
  }
}
const media = new Set();
for (const [,loc] of sitemap.matchAll(/<(?:loc|image:loc|video:content_loc|video:thumbnail_loc)>([^<]+)/g)) {
  const url = new URL(loc);
  assert.equal(url.origin, host);
  assert.equal(url.search + url.hash, "");
  if (/^\/(art|video|cinema)\//.test(url.pathname)) media.add(url.pathname);
}
const xmlPages = new Map([...sitemap.matchAll(/<url>\s*<loc>([^<]+)<\/loc>([\s\S]*?)<\/url>/g)].map(([,loc,xml]) => [loc,xml]));
assert.equal(xmlPages.size, rows.length * locales.length);
assert.equal((sitemap.match(/<loc>/g) ?? []).length, rows.length * locales.length);
assert.equal((sitemap.match(/<video:duration>20<\/video:duration>/g) ?? []).length, locales.length);
for (const [,link] of guide.matchAll(/\]\(([^)]+)\)/g)) assert.ok(xmlPages.has(link.split("#")[0]), link);
const linkedPages = new Set();
const social = new Set();
const alternateMap = entries => Object.fromEntries(entries.map(t => [t.hreflang, t.href]));
for (const row of paths) {
  const expected = Object.fromEntries(languages.map((lang, i) => [lang, host + row[i]]));
  expected["x-default"] = host + row[0];
  await Promise.all(row.map(async (path, i) => {
    const url = host + path;
    const html = await body(path);
    checkNames(html, path);
    checkCreatorLinks(html, path, locales[i]);
    assert.equal((html.match(/<h1[ >]/gi) ?? []).length, 1, path);
    for (const {href} of tags(html, /<a [^>]*>/g)) {
      if (!href?.startsWith("/") || href.startsWith("//")) continue;
      const destination = new URL(href, host);
      if (/^\/[^/]+\/(create|recover)$/.test(destination.pathname)) continue;
      assert.ok(xmlPages.has(host + destination.pathname), path + " links to " + href);
      linkedPages.add(host + destination.pathname);
    }
    const xml = xmlPages.get(url);
    assert.ok(xml, path);
    assert.equal(one(tags(html, /<html [^>]*>/gi), path + " html").lang, languages[i], path);
    const links = tags(html, /<link [^>]*>/g);
    const headIcons = tags(html.split("</head>", 1)[0], /<link [^>]*>/g)
      .filter(link => link.rel === "icon" || link.rel === "apple-touch-icon");
    assert.equal(headIcons.length, icons.length, path);
    for (const [file, rel, type, sizes] of icons) {
      const link = one(headIcons.filter(t => new URL(t.href, url).href === host + file), path + " " + file);
      assert.deepEqual([link.rel, link.type, link.sizes], [rel, type, sizes], path + " " + file);
    }
    const metadata = tags(html, /<meta [^>]*>/g);
    const values = key => metadata.filter(t => t.property === key || t.name === key).map(t => t.content);
    const meta = key => one(values(key), path + " " + key);
    assert.equal(one(links.filter(t => t.rel === "canonical"), path + " canonical").href, url);
    for (const list of [links.filter(t => t.hreflang), tags(xml, /<xhtml:link [^>]+>/g)]) {
      assert.equal(list.length, languages.length + 1, path);
      assert.deepEqual(alternateMap(list), expected, path);
    }
    const title = one([...html.matchAll(/<title>([^<]+)<\/title>/g)].map(m => m[1]), path + " title");
    assert.equal(title.split(brandName).length, 2);
    if (path === "/en") assert.equal(title, "Personalized Pet Movies from Your Photos | MyPawStory");
    assert.doesNotMatch(values("robots").join(" "), /noindex/);
    assert.match(meta("robots"), /max-image-preview:large/);
    assert.equal(meta("og:site_name"), brandName);
    assert.equal(meta("og:type"), "website");
    assert.equal(meta("og:url"), url);
    assert.equal(meta("og:locale"), ["en_US", "de_DE", "fr_FR", "pt_BR", "es_MX", "es_ES"][i]);
    assert.equal(values("og:locale:alternate").length, locales.length - 1);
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
    const page = one(data.filter(item => ["WebPage", "ContactPage"].includes(item["@type"])), path + " page schema");
    assert.equal(page.url, url);
    assert.equal(page.inLanguage, languages[i]);
    assert.equal(page.isPartOf["@id"], host + "/#website");
    assert.equal(page.publisher["@id"], host + "/#organization");
    if (page.primaryImageOfPage) assert.ok(xml.includes(page.primaryImageOfPage.contentUrl));
    if (row !== paths[0]) assert.equal(page.breadcrumb["@id"], url + "#breadcrumb");
    for (const entity of data) for (const [,link] of JSON.stringify(entity).matchAll(/"(https?:[^"]+)"/g)) {
      assert.ok(link === "https://schema.org" || link.startsWith(host + "/"), path);
    }
    if (row === paths[0]) {
      const rates = data.filter(item => item["@type"] === "Product").flatMap(item => item.offers);
      const starts = tags(html, /<a [^>]*>/g).filter(a => a.href?.includes("offer=video&amp;tier="));
      assert.equal(starts.length, rates.length, path + " movie links and prices");
      if (rates.length) {
        assert.deepEqual(rates.map(item => [item.priceCurrency, item.price]), [["USD","49.00"]]);
        for (const [index, tier] of ["short"].entries()) {
          const entry = path + "/pet-video-maker?offer=video&tier=" + tier;
          assert.equal(starts[index].href.replaceAll("&amp;", "&"), entry);
          assert.equal(rates[index].url, host + entry);
        }
      }
      const web = data.find(item => item["@type"] === "WebSite");
      const org = data.find(item => item["@type"] === "Organization");
      assert.equal(web.name, brandName);
      assert.equal(web.url, host + "/");
      assert.equal(web.publisher["@id"], org["@id"]);
      assert.equal(org.name, brandName);
      assert.equal(org.logo, host + "/art/publisher.png");
      const sample = one(tags(html, /<video [^>]*>/g), path + " movie");
      assert.equal(sample.src, `/cinema/pond.mp4`);
      assert.equal(sample.poster, "/cinema/pond.webp");
    } else {
      assert.equal(data.find(item => item["@type"] === "BreadcrumbList").itemListElement.at(-1).item, url);
    }
    // VideoAccess displays the editor sample after resolving the visitor's order in the browser.
    if (row === paths[1]) {
      const editor = data.find(item => item["@type"] === "WebApplication");
      assert.equal(editor.isAccessibleForFree, false);
      assert.ok([0, 1].includes(editor.offers.length));
      assert.ok(editor.offers.every(offer => offer.priceCurrency === "USD" &&
        Number(offer.price) === 49 && offer.description.startsWith("1080p")));
      const movie = editor.video;
      assert.equal(movie.duration, "PT20S");
      assert.equal(movie.inLanguage, languages[i]);
      const cues = (await readFile("public/cinema/pond-" + locales[i] + ".vtt", "utf8")).split(/\r?\n/).filter(line => line && line !== "WEBVTT" && !line.includes("-->"));
      assert.equal(cues.length, 6);
      assert.equal(movie.transcript, cues.join(" "));
      assert.equal(movie.contentUrl, `${host}/cinema/pond.mp4`);
      assert.ok(xml.includes(movie.contentUrl));
    }
  }));
}
assert.deepEqual(linkedPages, new Set(xmlPages.keys()), "Every public page has an internal link");
for (const path of media) {
  assert.match(path, /^\/(art|video|cinema)\/[\w-]+\.(webp|mp4)$/);
  if (live) {
    const response = await request(path, 200, { method: "HEAD" });
    assert.match(response.headers.get("content-type"), /^(image|video)\//);
    assert.doesNotMatch(response.headers.get("x-robots-tag") ?? "", /noindex/);
  } else {
    assert.ok((await readFile("public" + path)).length > 0);
  }
}
assert.equal(social.size, 10);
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
  for (const suffix of ["create","gift","recover","admin/reset"]) {
    const path = "/" + locale + "/" + suffix;
    const html = live ? await (await request(path)).text() : await body(path);
    assert.match(html, /<meta name="robots" content="noindex/);
    checkNames(html, path);
    checkCreatorLinks(html, path, locale);
  }
}
console.log(source, "passed 66 public pages, 4 icon assets, reciprocal alternates, JSON-LD, robots, 24 private pages, 90 localized creator menus and 10 social images");
console.log(pixelId ? source + " includes Meta Pixel " + pixelId + " on 90 pages."
  : "This local build omits Meta Pixel. Run npm run test:brand:live to check production.");
if (live) {
  // Stop at our own response. Never follow the image redirect into a real ad account.
  for (const cookie of ["", "pawstory_consent=essential", "pawstory_consent=analytics",
    "pawstory_consent=marketing; pawstory_admin_session=fixture"]) {
    const blocked = await request("/api/meta/pageview", 204, { headers: { cookie } });
    assert.equal(blocked.headers.get("location"), null);
  }
  const allowed = await request("/api/meta/pageview", 302, { headers: { cookie: "pawstory_consent=marketing" } });
  const target = new URL(allowed.headers.get("location"));
  assert.equal(target.origin + target.pathname, "https://www.facebook.com/tr/");
  assert.deepEqual(Object.fromEntries(target.searchParams), { id: pixelId, ev: "PageView", dl: host, noscript: "1" });
  assert.equal(allowed.headers.get("referrer-policy"), "no-referrer");
  assert.match(allowed.headers.get("cache-control") ?? "", /no-store/);
  console.log("Live consent checks passed for the no-script Pixel. Redirects stopped before Meta.");
  for (const alias of [previousOrigin, apexOrigin]) {
    for (const path of ["/sitemap.xml", "/en", "/de/personalisierter-hunde-comic?utm_source=meta&fbclid=test"]) {
      const response = await request(path, 308, { method: "HEAD" }, alias);
      assert.equal(response.headers.get("location"), host + path);
    }
  }
  const legacy = await request("/en/create?preview=saved", 200, {}, previousOrigin);
  assert.match(legacy.headers.get("x-robots-tag") ?? "", /noindex/i);
  for (const [cookie, target] of [["","en"],["pawstory_locale=de","de"],["pawstory_locale=es-es","es-es"],["pawstory_locale=es","es"]]) {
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
  for (const file of ["/art/publisher.png", "/cinema/pond.webp", "/cinema/pond.mp4", ...new Set(locales.map(locale => `/video/milo-story-${mediaLocale(locale)}.mp4`))]) {
    const response = await request(file, 200, { method: "HEAD" });
    assert.match(response.headers.get("content-type"), /^(image|video)\//);
  }
  const home = await body("/en");
  for (const id of ["examples", "pricing", "how-it-works"]) assert.ok(home.includes('id="' + id + '"'));
  console.log("Live root language, campaign, assets and 404 checks passed. Unavailable English plans:",
    1 - tags(home, /<a [^>]*>/g).filter(a => a.href?.includes("offer=video&amp;tier=")).length);
}
