import { brandName } from "@/lib/brand";

export function attachment(bytes: Uint8Array, format: "pdf" | "epub") {
  // Send a streaming response for books over the platform's buffered response
  // limit. The client checks the decoded byte count before offering the file.
  let offset = 0;
  const stream = new ReadableStream<Uint8Array>({
    pull(controller) {
      const chunk = bytes.subarray(offset, offset + 64 * 1024);
      controller.enqueue(chunk);
      offset += chunk.length;
      if (offset === bytes.length) controller.close();
    },
  });
  return new Response(stream, { headers: {
    "Content-Type": format === "pdf" ? "application/pdf" : "application/epub+zip",
    "Content-Disposition": `attachment; filename="${brandName}-book.${format}"`,
    "X-Book-Bytes": String(bytes.length),
    "Cache-Control": "private, no-store",
    "Referrer-Policy": "no-referrer",
    "X-Robots-Tag": "noindex, nofollow, noarchive",
    "X-Content-Type-Options": "nosniff",
  } });
}
