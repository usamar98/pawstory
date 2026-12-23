import assert from "node:assert/strict";
import { test } from "node:test";
import sharp from "sharp";
import Stripe from "stripe";
import { POST as preview } from "../app/api/preview/route";
import { GET as order } from "../app/api/orders/[id]/route";
import { movieChoiceSchema, normalizePhoto, projectSchema, storedProjectSchema } from "../lib/server/input";
import { stripeEvent } from "../lib/server/stripe";

test("preserves uploaded pet orientation and strips photo metadata during server re-encoding", async () => {
  const input = await sharp({ create: { width: 1450, height: 800, channels: 3, background: "#bb644a" } })
    .withMetadata({ orientation: 6, exif: { IFD0: { Artist: "Fixture" } } }).jpeg().toBuffer();
  const file = new File([new Uint8Array(input)], "reference.jpg", { type: "image/jpeg" });
  const info = await sharp(await normalizePhoto(file)).metadata();
  assert.equal(info.format, "jpeg");
  assert.ok(info.height! > info.width!);
  assert.equal(info.height, 1200);
  assert.equal(info.exif, undefined);
});

test("rejects misleading MIME types, undersized references, and more than five selected photos", async () => {
  const text = new File(["<svg xmlns=\"http://www.w3.org/2000/svg\"></svg>"], "bad.jpg", { type: "image/jpeg" });
  const tiny = await sharp({ create: { width: 32, height: 32, channels: 3, background: "white" } }).png().toBuffer();
  await assert.rejects(normalizePhoto(text), { message: "photoInvalid" });
  await assert.rejects(normalizePhoto(new File([new Uint8Array(tiny)], "tiny.png", { type: "image/png" })), { message: "photoInvalid" });
  const pet = { name: "Lúa", species: "cat", traits: ["curious"], photoCount: 2 };
  const valid = (...counts: number[]) => projectSchema.safeParse({ locale: "es", theme: "superhero", style: "watercolor",
    pets: counts.map(photoCount => ({ ...pet, photoCount })) }).success;
  assert.equal(valid(5), true);
  assert.equal(valid(3, 2), true);
  assert.equal(valid(6), false);
  assert.equal(valid(3, 3), false);
  assert.equal(valid(0, 5), false);
});

test("a prompt can supply the entire plot or customize a preset without requiring any personal details", () => {
  const profile = { locale: "en", species: "dog", style: "classic", name: "Milo" };
  const check = (fields: object) => movieChoiceSchema.safeParse({
    voice: "warm", subtitles: true, profile: { ...profile, ...fields },
  });
  const idea = "Follow the squeak across the rooftops";
  for (const bad of ["", "    ", " x  ", "a".repeat(241), "<script>"]) {
    assert.equal(check({ idea: bad }).success, false);
  }
  assert.equal(check({}).success, false);
  assert.equal(check({ idea, name: "" }).success, false);
  assert.equal(check({ idea }).data?.profile?.adventure, "original");
  assert.equal(check({ adventure: "original" }).success, false);
  assert.equal(check({ adventure: "birthday" }).success, true);
  assert.equal(check({ adventure: "letter", idea: "  rain " }).data?.profile?.idea, "rain");
  assert.equal(check({ adventure: "birthday", idea: "a".repeat(241) }).success, false);
  const book = { locale: "en", theme: "secret-life", style: "classic", adventure: "original",
    pets: [{ name: "Milo", species: "dog", traits: [], photoCount: 1 }] };
  assert.equal(projectSchema.safeParse(book).success, false);
  assert.equal(projectSchema.safeParse({ ...book, idea: "   " }).success, false);
  assert.equal(projectSchema.parse({ ...book, idea }).idea, idea);
  assert.equal(projectSchema.parse({ ...book, adventure: "secret-life", idea }).idea, idea);
  assert.equal(projectSchema.safeParse({ ...book, adventure: "birthday", idea }).success, false);
});

test("only new adventures are accepted for previews, while existing jobs retain their original theme", () => {
  const project = { locale: "en", style: "classic", pets: [{ name: "Milo", species: "dog", traits: [], photoCount: 1 }] };
  for (const theme of ["superhero", "secret-life", "birthday", "space-explorer", "pirate-treasure", "the-day-i-found-you"]) {
    assert.equal(projectSchema.safeParse({ ...project, theme }).success, true);
  }
  const retired = { ...project, theme: "christmas" };
  assert.equal(projectSchema.safeParse(retired).success, false);
  assert.deepEqual(storedProjectSchema.parse(retired), retired);
  assert.equal(storedProjectSchema.safeParse({ ...project, theme: "unknown" }).success, false);
});

test("validates Stripe's raw webhook signature and rejects mutation and replay outside the timestamp window", () => {
  const stripe = new Stripe("sk_test_offline_fixture");
  const secret = "whsec_offline_fixture";
  const payload = JSON.stringify({ id: "evt_fixture", type: "checkout.session.completed", data: { object: { payment_status: "unpaid" } } });
  const header = stripe.webhooks.generateTestHeaderString({ payload, secret });
  assert.equal(stripeEvent(stripe, payload, header, secret).id, "evt_fixture");
  assert.throws(() => stripeEvent(stripe, payload.replace("unpaid", "paid"), header, secret));
  const old = stripe.webhooks.generateTestHeaderString({ payload, secret, timestamp: Math.floor(Date.now() / 1000) - 600 });
  assert.throws(() => stripeEvent(stripe, payload, old, secret), /Timestamp outside/);
});

test("rejects cross-origin mutations and unsigned guest access", async () => {
  const badUpload = await preview(new Request("https://pawstory.example/api/preview", {
    method: "POST", headers: { origin: "https://foreign.example" },
  }));
  assert.equal(badUpload.status, 403);
  assert.match(badUpload.headers.get("Cache-Control") ?? "", /no-store/);
  const denied = await order(new Request("https://pawstory.example/api/orders/no-order"), {
    params: Promise.resolve({ id: "no-order" }),
  });
  assert.equal(denied.status, 404);
  assert.match(denied.headers.get("X-Robots-Tag") ?? "", /noindex/);
});
