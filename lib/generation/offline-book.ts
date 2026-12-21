import { readFile } from "node:fs/promises";
import path from "node:path";
import { brandName, languageTags, type Locale } from "../core";
import { phrase } from "../messages";
import { readerLabels, type BookStory } from "../reader";

type BookInput = Omit<BookStory, "labels"> & { locale: Locale };

// The HTML contains only the reader, a restricted set of story fields and the
// finished JPEGs. Never serialize an order record, a storage path or a signed URL.
export async function bookDownload(input: BookInput, readImage: (index: number) => Promise<Uint8Array>) {
  const { locale, title, dedication, pages } = input;
  const { policy, css, js } = JSON.parse(await readFile(path.join(process.cwd(), "out/reader.json"), "utf8"));
  const story: BookStory = {
    title, dedication, labels: readerLabels(locale),
    pages: pages.map(({ number, text, dialogue }) => ({ number, text, dialogue })),
  };
  // JSON is inert inside the data block. Escape '<' even in titles, dialogue
  // and dedications that contain a literal closing script tag.
  const json = JSON.stringify(story).replaceAll("<", "\\u003c");
  async function* render() {
    yield `<!doctype html><html lang="${languageTags[locale]}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${policy}">
<title>${brandName}</title><style>${css}</style></head><body>
<div id="root"></div><noscript>${phrase(locale, "bookBrowser")}</noscript>
<script type="application/json" id="book-data">{"story":${json},"images":[`;
    for (let index = 0; index <= pages.length; index++) {
      const image = await readImage(index);
      if (image[0] !== 0xff || image[1] !== 0xd8 || image.at(-2) !== 0xff || image.at(-1) !== 0xd9) {
        throw new Error("Incomplete comic image");
      }
      yield `${index ? "," : ""}"data:image/jpeg;base64,${Buffer.from(image).toString("base64")}"`;
    }
    yield `]}</script><script>${js}</script></body></html>`;
  }

  // Large books exceed the buffered response limit. Keep just one illustration
  // in flight and stop reading private storage when the customer disconnects.
  const chunks = render();
  const body = new ReadableStream<string>({
    async pull(controller) {
      const part = await chunks.next();
      if (part.done) controller.close();
      else controller.enqueue(part.value);
    },
    async cancel() { await chunks.return(undefined); },
  });
  return new Response(body.pipeThrough(new TextEncoderStream()), { headers: {
    "Content-Type": "application/octet-stream",
    "Content-Disposition": `attachment; filename="${brandName}-book.html"`,
    "Cache-Control": "private, no-store",
    "Referrer-Policy": "no-referrer",
    "X-Robots-Tag": "noindex, nofollow, noarchive",
    "X-Content-Type-Options": "nosniff",
  } });
}
