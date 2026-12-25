import { createHash, createPublicKey, verify } from "node:crypto";
import { isId } from "@/lib/core";
import { wakePreviewQueue } from "@/lib/generation/runner";
import { db } from "@/lib/server/db";

export const runtime = "nodejs";
export const maxDuration = 140;

let cached: { expires: number; keys: string[] } | undefined;
async function signingKeys() {
  if (cached && cached.expires > Date.now()) return cached.keys;
  const result = await fetch("https://rest.fal.ai/.well-known/jwks.json", {
    redirect: "error", signal: AbortSignal.timeout(4000), cache: "no-store",
  });
  if (!result.ok) throw new Error("Signing keys unavailable");
  const { keys } = await result.json() as { keys: { x: string }[] };
  const valid = keys.map(k => k.x).filter(x => /^[\w-]{43}$/.test(x));
  if (!valid.length) throw new Error("Signing keys unavailable");
  cached = { expires: Date.now() + 3600_000, keys: valid };
  return valid;
}

// A signed notification is only a wake-up. No URLs, images, costs or other
// result data from the webhook are trusted. Fetch with the saved receipt.
export async function POST(request: Request) {
  const read = (name: string) => request.headers.get("x-fal-webhook-" + name) ?? "";
  const id = read("request-id"), user = read("user-id"), timestamp = read("timestamp"), signature = read("signature");
  const reply = (status: number) => new Response(null, { status });
  if (!isId(id) || !user || !/^\d{10}$/.test(timestamp) || Math.abs(Date.now() / 1000 - Number(timestamp)) > 300 ||
      !/^[a-f0-9]{128}$/i.test(signature) || !request.body) return reply(401);
  try {
    const body = request.body.getReader();
    const hash = createHash("sha256");
    let size = 0;
    for (;;) {
      const part = await body.read();
      if (part.done) break;
      size += part.value.length;
      if (size > 512_000) { await body.cancel(); return reply(413); }
      hash.update(part.value);
    }
    const message = Buffer.from([id, user, timestamp, hash.digest("hex")].join("\n"));
    const ok = (await signingKeys()).some(x => verify(null, message,
      createPublicKey({ key: { kty: "OKP", crv: "Ed25519", x }, format: "jwk" }), Buffer.from(signature, "hex")));
    if (!ok) return reply(401);
    const { data, error } = await db().from("generation_jobs").select("id").eq("kind", "preview")
      .eq("status", "queued").lte("available_at", new Date().toISOString())
      .eq("state->illustrations->cover->receipt->>request_id", id).limit(1);
    if (error) return reply(503);
    if (data?.length) wakePreviewQueue();
    return reply(204);
  } catch { return reply(503); }
}
