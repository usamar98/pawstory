import { createHash } from "node:crypto";
import { strToU8, zipSync, type Zippable } from "fflate";
import { brandName, languageTags, type Locale } from "../core";
import { phrase } from "../messages";

type Story = {
  title: string;
  locale: Locale;
  dedication: string | null;
  pages: { number: number; text: string; dialogue: string }[];
};

// Every user and model string is plain text in both the package and XHTML.
function xml(value: string) {
  return value.replace(/[^\u0009\u000a\u000d\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu, "")
    .replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

const declaration = '<?xml version="1.0" encoding="UTF-8"?>';
const pageHead = `<meta name="viewport" content="width=900, height=1200"/>
<style>html,body{margin:0;padding:0;background:#fff7e8}img{display:block;width:100%;height:auto}
main{box-sizing:border-box;margin:36px;border:5px solid #f6dfa7;padding:180px 54px;height:1128px;
text-align:center;color:#27221d}h1{font:54px serif;color:#ab3c28}p{font:38px/1.3 sans-serif;overflow-wrap:anywhere}</style>`;

export async function renderEpub(story: Story, readImage: (number: number) => Promise<Uint8Array>) {
  const { locale } = story;
  const language = languageTags[locale];
  const title = xml(story.title);
  const contents = phrase(locale, "bookContents");
  const cover = phrase(locale, "bookCover");
  const pageLabel = phrase(locale, "page");
  const dedication = story.dedication?.trim();
  // EPUB requires mimetype to be the very first ZIP member and stored as-is.
  const files: Zippable = {
    mimetype: [strToU8("application/epub+zip"), { level: 0 }],
    "META-INF/container.xml": strToU8(declaration + `<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
      <rootfiles><rootfile full-path="EPUB/package.opf" media-type="application/oebps-package+xml"/></rootfiles></container>`),
  };
  const manifest = ['<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>'];
  const spine: string[] = [], toc: string[] = [], pageList: string[] = [];
  const identifier = createHash("sha256").update(language).update(title).update(dedication ?? "");
  function document(label: string, body: string, fixed = true) {
    return strToU8(declaration + `<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"
      lang="${language}" xml:lang="${language}"><head><title>${xml(label)}</title>${fixed ? pageHead : ""}</head><body>${body}</body></html>`);
  }
  function leaf(id: string, label: string, side: "center" | "left" | "right", body: string) {
    files[`EPUB/${id}.xhtml`] = document(label, body);
    manifest.push(`<item id="${id}" href="${id}.xhtml" media-type="application/xhtml+xml"/>`);
    spine.push(`<itemref idref="${id}" properties="rendition:page-spread-${side}"/>`);
    toc.push(`<li><a href="${id}.xhtml">${xml(label)}</a></li>`);
  }
  async function illustrated(number: number, label: string, description: string) {
    const bytes = await readImage(number);
    if (bytes[0] !== 255 || bytes[1] !== 216 || bytes.at(-2) !== 255 || bytes.at(-1) !== 217) {
      throw new Error("Incomplete comic image");
    }
    identifier.update(bytes);
    const id = number ? "page-" + number : "cover";
    const image = "images/" + id + ".jpg";
    files["EPUB/" + image] = [bytes, { level: 0 }];
    manifest.push(`<item id="art-${id}" href="${image}" media-type="image/jpeg"${number ? "" : ' properties="cover-image"'}/>`);
    leaf(id, label, number === 0 ? "center" : number % 2 ? "left" : "right",
      `<img src="${image}" alt="${xml(description)}"/>`);
    if (number) pageList.push(`<li><a href="${id}.xhtml">${number}</a></li>`);
  }

  await illustrated(0, cover, story.title);
  if (dedication) {
    const label = phrase(locale, "dedication");
    leaf("dedication", label, "center", `<main><h1>${xml(label)}</h1><p>${xml(dedication)}</p></main>`);
  }
  for (const { number, text, dialogue } of story.pages) {
    await illustrated(number, pageLabel + " " + number, dialogue ? text + " “" + dialogue + "”" : text);
  }
  files["EPUB/nav.xhtml"] = document(contents, `
    <nav epub:type="toc"><h1>${title}</h1><ol>${toc.join("")}</ol></nav>
    <nav epub:type="landmarks" hidden="hidden"><h2>${xml(contents)}</h2><ol>
      <li><a epub:type="cover" href="cover.xhtml">${xml(cover)}</a></li>
      <li><a epub:type="bodymatter" href="page-1.xhtml">${xml(phrase(locale, "reader"))}</a></li>
    </ol></nav><nav epub:type="page-list" hidden="hidden"><h2>${xml(pageLabel)}</h2><ol>${pageList.join("")}</ol></nav>`, false);
  const modified = new Date().toISOString().replace(/\.\d+Z$/, "Z");
  files["EPUB/package.opf"] = strToU8(declaration + `
    <package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="book-id">
      <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
        <dc:identifier id="book-id">${brandName}-${identifier.digest("hex")}</dc:identifier>
        <dc:title>${title}</dc:title><dc:language>${language}</dc:language><dc:creator>${brandName}</dc:creator>
        <meta property="dcterms:modified">${modified}</meta>
        <meta property="rendition:layout">pre-paginated</meta>
        <meta property="rendition:spread">landscape</meta>
      </metadata>
      <manifest>${manifest.join("")}</manifest>
      <spine page-progression-direction="ltr">${spine.join("")}</spine>
    </package>`);
  return zipSync(files);
}
