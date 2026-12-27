import assert from "node:assert/strict";
import { randomUUID, createHash, generateKeyPairSync, sign } from "node:crypto";
import { test, type TestContext } from "node:test";
import { PDFDocument } from "pdf-lib";
import sharp from "sharp";
import { POST as falCallback } from "../app/api/webhooks/fal-preview/route";
import { GET as runCron } from "../app/api/cron/route";
import { languageTags, locales, plans, type Locale, type ProjectInput } from "../lib/core";
import { coverLayout, renderArtwork, renderPdf, renderShare } from "../lib/generation/compose";
import { GenerationError } from "../lib/generation/config";
import { imageProvider } from "../lib/generation/images";
import { type StorySpec } from "../lib/generation/schemas";
import { writeMovie, writePreview, writeStory } from "../lib/generation/story";
import { newProfile } from "../lib/movie";
import { advanceJob, type GenerationJob } from "../lib/generation/worker";

const pet = { name: "Nöel", species: "dog", photoCount: 1, traits: ["curious"] } as const;
const project: ProjectInput = {
  locale: "fr", theme: "christmas", style: "classic", pets: [{ ...pet, traits: [...pet.traits] }],
};
const preview = {
  title: "Nöel et le trésor du cœur", intro: "Au pied du sapin, son flair change tout.", coverScene: "Find a warm light among snowy trees.",
  characters: [{ petNumber: 1, furAndMarkings: "white blaze", eyes: "brown", ears: "pointed", build: "short", distinctiveFeatures: "dark nose", comicWardrobe: "a teal scarf" }],
};
const receipt = {
  request_id: "764cabcf-b745-4b3e-ae38-1200304cf45b",
  status_url: "https://queue.fal.run/google/nano-banana-2.1/requests/764cabcf-b745-4b3e-ae38-1200304cf45b/status",
  response_url: "https://queue.fal.run/google/nano-banana-2.1/requests/764cabcf-b745-4b3e-ae38-1200304cf45b",
};
const usage = { input_tokens: 146, output_text_tokens: 21, output_image_tokens: 1100, cost: 0.04131 };

function environment(t: TestContext, variables: Record<string, string>) {
  for (const [key, value] of Object.entries(variables)) {
    const old = process.env[key];
    process.env[key] = value;
    t.after(() => {
      if (old === undefined) delete process.env[key];
      else process.env[key] = old;
    });
  }
}

test("the preview and both paid book lengths respect the language, prompt and chosen adventure", async t => {
  environment(t, { OPENAI_API_KEY: "fixture" });
  let expected = "", count = 0;
  const idea = "Milo finds a bell in the garden";
  let selected: ProjectInput;
  t.mock.method(globalThis, "fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    const body = await new Request(input, init).json();
    const [instructions, data] = body.input[1].content;
    assert.ok(instructions.text.includes(expected));
    assert.equal(JSON.parse(data.text).idea, selected.idea);
    assert.ok(!instructions.text.includes(idea));
    if (selected.adventure === "original") {
      assert.match(instructions.text, /main plot/);
      assert.doesNotMatch(JSON.stringify(body.input), /secret-life|double life/);
    } else if (selected.adventure === "golden-butterfly") {
      assert.match(instructions.text, /golden butterfly.*hidden garden.*paw print/i);
      assert.doesNotMatch(instructions.text, /farewell|remembered pet|double life/i);
    } else {
      assert.match(instructions.text, /superhero/);
      if (selected.idea) assert.match(instructions.text, /Weave the customer/);
    }
    const reply = count ? {
      title: "Milo", subtitle: "", summary: "Milo", tone: "warm", ending: "Milo", dedication: "",
      characters: preview.characters, coverScene: preview.coverScene,
      pages: Array.from({ length: count }, () => ({ text: expected, scene: "Milo", dialogue: "" })),
    } : preview;
    return Response.json({ id: "fixture", model: body.model, status: "completed",
      output: [{ type: "message", role: "assistant", content: [{ type: "output_text", text: JSON.stringify(reply) }] }] });
  });
  for (const locale of locales) {
    expected = languageTags[locale];
    for (const choice of [
      { theme: "superhero" }, { theme: "superhero", adventure: "superhero", idea },
      { theme: "secret-life", adventure: "original", idea },
      { theme: "secret-life", adventure: "golden-butterfly" },
    ] as const) {
      count = 0;
      selected = { ...project, locale, ...choice };
      await writePreview(selected, []);
      for (const tier of ["basic", "premium"] as const) {
        count = plans[tier].pages;
        const story = await writeStory(selected, preview, selected.theme, count, tier === "premium" ? "Milo" : "");
        assert.equal(story.result.pages.length, count);
        assert.equal(story.result.pages[0].text, expected);
        assert.equal(story.result.dedication, tier === "basic" ? "" : "Milo");
      }
    }
  }
});

test("new movies follow the butterfly and scheduled legacy movies keep their original title and premise", async t => {
  environment(t, { OPENAI_API_KEY: "fixture" });
  t.mock.method(globalThis, "fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    const body = await new Request(input, init).json();
    const [instructions, data] = body.input[1].content;
    const { adventure } = JSON.parse(data.text);
    assert.match(instructions.text, adventure === "heaven" ? /remembered pet/ : /golden butterfly.*hidden garden/i);
    const shots = Array.from({ length: 6 }, () => ({ line: "Milo", scene: "Garden", action: "Run" }));
    return Response.json({ id: "fixture", model: body.model, status: "completed",
      output: [{ type: "message", role: "assistant", content: [{ type: "output_text", text: JSON.stringify({ shots, ...(body.text.format.schema.properties.continuity && { continuity: "A golden garden." }) }) }] }] });
  });
  const profile = { ...newProfile("en"), name: "Milo" };
  assert.equal((await writeMovie(6, { ...profile, adventure: "golden-butterfly" })).title, "Milo · The Golden Butterfly");
  assert.equal((await writeMovie(6, { ...profile, style: "cinematic", adventure: "heaven" })).title, "Milo · A Letter From Heaven");
});

test("renders the PDF and correctly sized export JPEGs offline", async () => {
  const titles: Record<Locale, string> = {
    en: "Rosie’s Adventure", de: "Für Tüpfel – Grüße am Fuß der Eiche", fr: "Cœur léger à Noël, déjà l’été",
    "pt-br": "A missão do coração do cão", es: "¡La increíble montaña de Ramón!", "es-es": "¡La increíble expedición de Lucía!",
  };
  const art = await sharp({ create: { width: 1000, height: 1050, channels: 3, background: "#95ad83" } }).jpeg().toBuffer();
  for (const [locale, title] of Object.entries(titles) as [Locale, string][]) {
    const story: StorySpec = {
      title, subtitle: title, summary: title, tone: "Warm", ending: title, dedication: title,
      coverScene: preview.coverScene, characters: preview.characters, pages: [{ text: title, dialogue: title, scene: preview.coverScene }],
    };
    const pdf = await PDFDocument.load(await renderPdf(story, locale, "standard", async () => art));
    assert.equal(pdf.getTitle(), title);
    assert.equal(pdf.getCreator(), "MyPawStory");
    assert.equal(pdf.getPageCount(), 3);
  }
  const cover = await renderArtwork(coverLayout(titles.fr, "", "fr", true), art, 900);
  const square = await renderShare(titles.fr, art, false);
  const portrait = await renderShare(titles.fr, art, true);
  for (const [image, w, h] of [[cover, 900, 1200], [square, 1080, 1080], [portrait, 1080, 1920]] as const) {
    const { width, height, format } = await sharp(image).metadata();
    assert.deepEqual([width, height, format], [w, h, "jpeg"]);
  }
});

test("fal submits once and polls private, metered output with scoped credentials", async (t) => {
  environment(t, { FAL_KEY: "fake-fal-key", FAL_PREVIEW_MODEL: "google/nano-banana-2.1/edit", FAL_IMAGE_MODEL: "google/nano-banana-2.1/edit" });
  let state = "IN_PROGRESS";
  let outputUrl = "https://v3b.fal.media/files/b/testing/art.jpg";
  let submits = 0;
  const reference = "https://photos.invalid/signed.jpg";
  t.mock.method(globalThis, "fetch", async (input: URL | RequestInfo, init?: RequestInit) => {
    const request = new Request(input, init);
    const uri = new URL(request.url);
    if (request.method === "POST" && uri.hostname === "queue.fal.run") {
      submits += 1;
      assert.equal(uri.pathname, "/google/nano-banana-2.1/edit");
      assert.equal(request.headers.get("Authorization"), "Key fake-fal-key");
      assert.equal(request.headers.get("X-Fal-Store-IO"), "0");
      assert.equal(request.headers.get("X-Fal-No-Retry"), "1");
      assert.deepEqual(JSON.parse(request.headers.get("X-Fal-Object-Lifecycle-Preference")!), { expiration_duration_seconds: 7200, initial_acl: { default: "hide" } });
      const body = await request.json();
      assert.deepEqual(body.image_urls, [reference]);
      assert.equal(body.resolution, "2K");
      assert.equal(typeof body.seed, "number");
      return Response.json(receipt);
    }
    if (uri.href === receipt.status_url) return Response.json({ status: state });
    if (uri.href === receipt.response_url) return Response.json({ images: [{ url: outputUrl }], usage });
    if (uri.href === "https://rest.fal.ai/storage/auth/token?storage_type=fal-cdn-v3") {
      assert.equal(request.headers.get("Authorization"), "Key fake-fal-key");
      return Response.json({ token: "fake-private-cdn-token" });
    }
    if (uri.href === outputUrl && uri.hostname === "v3b.fal.media") {
      assert.equal(request.headers.get("Authorization"), "Bearer fake-private-cdn-token");
      return new Response("image bytes", { headers: { "Content-Type": "image/jpeg" } });
    }
    throw new Error("Unexpected request in fal test");
  });
  const handle = await imageProvider.submit({ prompt: "An original pet character", referenceUrls: [reference], quality: "premium", aspectRatio: "3:4", sceneKey: "cover" });
  assert.deepEqual(await imageProvider.retrieve(handle), { status: "waiting" });
  state = "COMPLETED";
  const result = await imageProvider.retrieve(handle);
  assert.deepEqual(result, { status: "complete", bytes: Buffer.from("image bytes"), usage });
  outputUrl = "https://untrusted.invalid/art.jpg";
  await assert.rejects(imageProvider.retrieve(handle), { message: "image_cdn_origin" });
  assert.equal(submits, 1);
});

test("OpenAI preview uses signed image input, disables storage, and checks output", async (t) => {
  environment(t, { OPENAI_API_KEY: "fake-openai-key", OPENAI_BASE_URL: "https://writer.invalid/v1", OPENAI_MODEL: "gpt-5.4-mini" });
  const url = "https://photos.invalid/signed.jpg";
  let responseValue = preview;
  t.mock.method(globalThis, "fetch", async (input: URL | RequestInfo, init?: RequestInit) => {
    const request = new Request(input, init);
    assert.equal(request.url, "https://writer.invalid/v1/responses");
    const body = await request.json();
    assert.equal(body.store, false);
    assert.equal(body.model, "gpt-5.4-mini");
    assert.equal(body.text.format.type, "json_schema");
    assert.equal(body.text.format.strict, true);
    assert.deepEqual(body.input[1].content.at(-1), { type: "input_image", image_url: url, detail: "high" });
    return Response.json({
      id: "resp_test", model: body.model, status: "completed",
      output: [{ type: "message", role: "assistant", content: [{ type: "output_text", text: JSON.stringify(responseValue) }] }],
      usage: { input_tokens: 300, output_tokens: 241 },
    });
  });
  const first = await writePreview(project, [{ petIndex: 0, url }]);
  assert.deepEqual(first.result, preview);
  assert.equal(first.usage.outputTokens, 241);
  responseValue = { ...preview, characters: [{ ...preview.characters[0], petNumber: 3 }] };
  await assert.rejects(writePreview(project, [{ petIndex: 0, url }]), { message: "story_character_mismatch", retryable: true });
});

test("all locales can finish a preview in one lease, reusing the same high-detail references and metering one image", async t => {
  environment(t, {
    NEXT_PUBLIC_SUPABASE_URL: "https://database.invalid", SUPABASE_SERVICE_ROLE_KEY: "fixture",
    FAL_KEY: "fixture", FAL_PREVIEW_MODEL: "google/nano-banana-2.1/edit", OPENAI_API_KEY: "fixture",
    VERCEL_ENV: "production",
  });
  let job: GenerationJob, locale: Locale = "de";
  let signs = 0, charges = 0, statuses = 0;
  const checkpoints: number[] = [];
  const artwork = await sharp({ create: { width: 900, height: 1200, channels: 3, background: "#a33520" } }).jpeg().toBuffer();
  const referenceUrls: string[] = [];
  t.mock.method(globalThis, "fetch", async (input: URL | RequestInfo, init?: RequestInit) => {
    const request = new Request(input, init);
    const url = new URL(request.url);
    if (url.pathname.endsWith("/story_projects")) return Response.json([{ input: {
      ...project, locale, theme: "superhero", pets: [{ ...pet, photoCount: 3 }],
      ...(locale === "fr" ? { idea: "Find a bell" } : {}),
    } }]);
    if (url.pathname.endsWith("/pet_images")) return Response.json([0,1,2].map(position => ({
      pet_index: 0, position, object_path: position + ".jpg",
    })));
    if (url.pathname.includes("/object/sign/")) {
      signs++;
      return Response.json({ signedURL: url.pathname.slice(11) + "?token=fixture" });
    }
    if (url.pathname.endsWith("/generation_jobs")) {
      assert.equal(url.searchParams.get("run_token"), "eq." + job.run_token);
      const patch = await request.json();
      checkpoints.push(patch.progress);
      return Response.json([{ id: job.id }]);
    }
    if (url.hostname === "api.openai.com") {
      const body = await request.json();
      const images = body.input[1].content.filter((entry: { type: string }) => entry.type === "input_image");
      assert.equal(images.length, 3);
      for (const image of images) { assert.equal(image.detail, "high"); referenceUrls.push(image.image_url); }
      assert.match(body.input[1].content[0].text, new RegExp(languageTags[locale]));
      return Response.json({ id: "fixture", model: body.model, status: "completed",
        output: [{ type: "message", role: "assistant", content: [{ type: "output_text", text: JSON.stringify(preview) }] }] });
    }
    if (url.hostname === "queue.fal.run" && request.method === "POST") {
      const body = await request.json();
      assert.deepEqual(body.image_urls, referenceUrls);
      assert.equal(body.resolution, "1K");
      assert.equal(body.thinking_level, locale === "fr" ? undefined : "minimal");
      assert.equal(url.searchParams.get("fal_webhook"), "https://www.mypawstory.app/api/webhooks/fal-preview");
      assert.match(body.prompt, /white blaze/);
      charges++;
      return Response.json(receipt);
    }
    if (url.href === receipt.status_url) {
      assert.ok(checkpoints.includes(53));
      return Response.json({ status: statuses++ === 0 ? "IN_PROGRESS" : "COMPLETED" });
    }
    if (url.href === receipt.response_url) return Response.json({ images: [{ url: "https://v3b.fal.media/files/b/mock/cover.jpg" }], usage });
    if (url.hostname === "rest.fal.ai") return Response.json({ token: "fixture" });
    if (url.hostname === "v3b.fal.media") return new Response(new Uint8Array(artwork), { headers: { "Content-Type": "image/jpeg" } });
    if (url.pathname.includes("/storage/v1/object/") && request.method === "POST") return Response.json({ Key: "ok" });
    throw new Error("Unexpected network call in cover test");
  });
  for (locale of locales) {
    job = { id: randomUUID(), project_id: randomUUID(), run_token: randomUUID(), stage: "pending", kind: "preview", state: {},
      order_item_id: null, deadline_at: new Date(Date.now() + 600_000).toISOString(), estimated_cents: 0, budget_cents: 20, progress: 0, failures: 0 };
    referenceUrls.length = 0;
    checkpoints.length = 0;
    const result = await advanceJob(job, true);
    assert.equal(result.stage, "completed");
    assert.equal(result.preview?.cover_path, job.project_id + "/previews/cover.jpg");
    assert.deepEqual(checkpoints, [6, 30, 30, 53, 85]);
    assert.deepEqual(result.preview?.character, { characters: preview.characters, art_path: job.project_id + "/previews/cover-art.jpg" });
  }
  assert.equal(charges, locales.length);
  assert.equal(statuses, locales.length + 1);
  assert.equal(signs, locales.length * 3);
});

test("fal wake-up verifies the signed body and timestamp and ignores unrecognized receipts", async t => {
  environment(t, { NEXT_PUBLIC_SUPABASE_URL: "https://database.invalid", SUPABASE_SERVICE_ROLE_KEY: "fixture" });
  const { publicKey, privateKey } = generateKeyPairSync("ed25519");
  const timestamp = String(Math.floor(Date.now() / 1000));
  const body = JSON.stringify({ status: "OK", payload: { url: "https://untrusted.invalid/" } });
  const signed = [receipt.request_id, "fixture", timestamp, createHash("sha256").update(body).digest("hex")].join("\n");
  const signature = sign(null, Buffer.from(signed), privateKey).toString("hex");
  let lookups = 0;
  t.mock.method(globalThis, "fetch", async (input: URL | RequestInfo, init?: RequestInit) => {
    const url = new URL(new Request(input, init).url);
    if (url.href === "https://rest.fal.ai/.well-known/jwks.json") return Response.json({ keys: [publicKey.export({ format: "jwk" })] });
    assert.equal(url.hostname, "database.invalid");
    assert.equal(url.searchParams.get("state->illustrations->cover->receipt->>request_id"), "eq." + receipt.request_id);
    assert.equal(url.searchParams.get("status"), "eq.queued");
    lookups++;
    return Response.json([]);
  });
  const callback = (text: string, stamp = timestamp) => falCallback(new Request("https://storefront.invalid/api/webhooks/fal-preview", {
    method: "POST", body: text, headers: { "x-fal-webhook-request-id": receipt.request_id, "x-fal-webhook-user-id": "fixture",
      "x-fal-webhook-timestamp": stamp, "x-fal-webhook-signature": signature },
  }));
  assert.equal((await callback(body, "1000000000")).status, 401);
  assert.equal((await callback(body + " ")).status, 401);
  assert.equal(lookups, 0);
  assert.equal((await callback(body)).status, 204);
  assert.equal(lookups, 1);
});

test("worker records an outgoing submission before dispatch and fails closed after a lost response", async (t) => {
  environment(t, {
    NEXT_PUBLIC_SUPABASE_URL: "https://database.invalid", SUPABASE_SERVICE_ROLE_KEY: "fake-service-key",
    FAL_KEY: "fake-fal-key", FAL_PREVIEW_MODEL: "google/nano-banana-2.1/edit", FAL_PREVIEW_ESTIMATED_CENTS: "7",
  });
  const job: GenerationJob = {
    id: "9366a66e-956d-4a81-ba65-b82e596fe887", kind: "preview", project_id: "c042def4-b777-47ef-845d-e12ddab471df",
    order_item_id: null, stage: "illustrations", state: { preview }, progress: 30, failures: 0,
    deadline_at: new Date(Date.now() + 60_000).toISOString(), run_token: "0022577a-d935-4f3e-a384-2e5837d7bfd5",
    budget_cents: 20, estimated_cents: 2,
  };
  let saved: unknown;
  let calls = 0;
  t.mock.method(globalThis, "fetch", async (input: URL | RequestInfo, init?: RequestInit) => {
    const request = new Request(input, init);
    const url = new URL(request.url);
    if (url.hostname === "database.invalid") {
      switch (url.pathname) {
        case "/rest/v1/story_projects": return Response.json([{ input: project }]);
        case "/rest/v1/pet_images": return Response.json([{ pet_index: 0, position: 0, object_path: "ref.jpg" }]);
        case "/storage/v1/object/sign/pawstory-private/ref.jpg": return Response.json({ signedURL: "/object/sign/pawstory-private/ref.jpg?token=integration-test" });
        case "/rest/v1/generation_jobs": {
          assert.equal(request.method, "PATCH");
          assert.equal(url.searchParams.get("run_token"), `eq.${job.run_token}`);
          assert.match(url.searchParams.get("lease_expires_at") ?? "", /^gt\./);
          const update = await request.json();
          assert.equal(update.estimated_cents, 9);
          assert.equal(update.state.illustrations.cover.submissionPending, true);
          saved = update.state;
          return Response.json([{ id: job.id }]);
        }
      }
    }
    if (url.hostname === "queue.fal.run" && request.method === "POST") {
      assert.ok(saved);
      calls += 1;
      throw new Error("Simulated reply lost after submission");
    }
    throw new Error("Unexpected request in worker test");
  });
  const failClosed = (error: unknown) => error instanceof GenerationError && error.submissionUncertain && !error.retryable;
  await assert.rejects(advanceJob(job), failClosed);
  await assert.rejects(advanceJob({ ...job, state: saved, estimated_cents: 9 }), failClosed);
  assert.equal(calls, 1);
});

for (const [count, cast, quality, budget] of [[6, 1, "standard", 71], [18, 1, "standard", 155], [18, 2, "standard", 155], [24, 5, "premium", 278]] as const)
test(`paid worker resumes a rejected submission and delivers ${count} pages with ${cast} pets`, async (t) => {
  const fromMovie = count === 18 && cast === 1;
  let hasScreenplay = false;
  const group = { ...project, ...(fromMovie && {
    theme:"superhero" as const, product:"video", movieComic:{title:"Le petit canard",premise:"An unexpected rescue"},
  }), pets: Array.from({ length: cast }, (_, i) => ({ ...project.pets[0], name: "Pet " + i })) };
  const characters = group.pets.map((_, n) => ({ ...preview.characters[0], petNumber: n + 1 }));
  const references = group.pets.map((_, pet_index) => ({ pet_index, position: 0, object_path: "ref" + pet_index + ".jpg" }));
  environment(t, {
    NEXT_PUBLIC_SUPABASE_URL: "https://database.invalid", SUPABASE_SERVICE_ROLE_KEY: "fake-service-key",
    OPENAI_API_KEY: "fake-openai-key", OPENAI_BASE_URL: "https://writer.invalid/v1", OPENAI_MODEL: "gpt-5.4-mini", LLM_STORY_ESTIMATED_CENTS: "4",
    FAL_KEY: "fake-fal-key", FAL_IMAGE_MODEL: "google/nano-banana-2.1/edit", FAL_STANDARD_ESTIMATED_CENTS: "7", FAL_PREMIUM_ESTIMATED_CENTS: "10",
  });
  const projectId = randomUUID();
  const orderId = randomUUID();
  const orderItemId = randomUUID();
  const priorArt = `${projectId}/previews/cover-art.jpg`;
  const edge = quality === "premium" ? 1536 : 900;
  const publishableArt = Uint8Array.from(await sharp({ create: { width: edge, height: edge, channels: 3, background: "#95ad83" } }).jpeg().toBuffer());
  const artefacts = new Map<string, ArrayBuffer>();
  const output: StorySpec = {
    title: preview.title, subtitle: "Une BD unique", summary: preview.intro, tone: "Chaleureux", ending: "Nöel rentre chez lui.", dedication: "",
    coverScene: preview.coverScene, characters,
    pages: Array.from({ length: count }, (_, i) => ({ text: `Planche ${i + 1} à Noël.`, dialogue: "Ça y est !", scene: `A new winter scene at location ${i + 1}.` })),
  };
  let job: GenerationJob = {
    id: randomUUID(), kind: "comic", project_id: projectId, order_item_id: orderItemId, stage: "story", state: {},
    progress: 6, failures: 0, deadline_at: new Date(Date.now() + 300_000).toISOString(), run_token: randomUUID(),
    budget_cents: budget, estimated_cents: 0, created_at:new Date().toISOString(),
  };
  let paid = false;
  let stories = 0;
  let tries = 0;
  const issued = new Set<string>();
  let onceRejected = false;
  const basePath = "/storage/v1/object/";
  t.mock.method(globalThis, "fetch", async (input: URL | RequestInfo, init?: RequestInit) => {
    const request = new Request(input, init);
    const url = new URL(request.url);
    if (url.hostname === "database.invalid") {
      switch (url.pathname) {
        case "/rest/v1/story_projects": return Response.json([{ input: group }]);
        case "/rest/v1/pet_images": return Response.json(references);
        case "/rest/v1/previews":
          assert.equal(fromMovie,false);
          return Response.json([{ ...preview, character: { characters, art_path: priorArt } }]);
        case "/rest/v1/analytics_events":
          assert.ok(fromMovie);
          assert.equal(url.searchParams.get("dedupe_key"),"eq.video_scene:"+orderId+":0");
          assert.equal(url.searchParams.get("order_id"),"eq."+orderId);
          return Response.json(hasScreenplay ? [{ screenplay:{lines:["Un petit canard","perdu dans la forêt","retrouve enfin son chemin"]} }] : []);
        case "/rest/v1/orders": return Response.json(paid ? [{ id: orderId }] : []);
        case "/rest/v1/order_items": return Response.json([{ order_id: orderId, theme: group.theme, pages: count, quality, dedication: "" }]);
        case "/rest/v1/generation_jobs": {
          assert.equal(request.method, "PATCH");
          const { state, estimated_cents } = await request.json();
          job = { ...job, state, estimated_cents };
          return Response.json([{ id: job.id }]);
        }
      }
      if (url.pathname.startsWith(`${basePath}sign/`)) {
        return Response.json({ signedURL: `${url.pathname.replace("/storage/v1", "")}?token=integration-test` });
      }
      if (url.pathname.startsWith(basePath)) {
        const key = url.pathname.slice(basePath.length).replace(/^authenticated\//, "").replace(/^pawstory-private\//, "");
        if (request.method === "POST" || request.method === "PUT") {
          artefacts.set(key, await request.arrayBuffer());
          return Response.json({ Key: key });
        }
        const file = artefacts.get(key);
        return file ? new Response(file, { headers: { "Content-Type": "image/jpeg" } }) : new Response(null, { status: 404 });
      }
    }
    if (url.hostname === "writer.invalid") {
      stories += 1;
      if (fromMovie) {
        const prompt = await request.text();
        assert.match(prompt,/perdu dans la forêt/);
        assert.match(prompt,/An unexpected rescue/);
        assert.match(prompt,/input_image/);
      }
      return Response.json({
        id: "resp_paid", model: "gpt-5.4-mini", status: "completed",
        output: [{ type: "message", role: "assistant", content: [{ type: "output_text", text: JSON.stringify(output) }] }],
        usage: { input_tokens: 400, output_tokens: 590 },
      });
    }
    if (url.hostname === "queue.fal.run") {
      if (request.method === "POST") {
        const attempt = ++tries;
        const body = await request.json();
        assert.equal(body.resolution, quality === "standard" ? "1K" : "2K");
        assert.equal(body.image_urls.length, fromMovie && attempt === 1 ? cast : cast + 1);
        if (attempt === 1) assert.ok(body.prompt.includes(`Show exactly ${cast} pets together`));
        if (attempt === 2) return Response.json({ error: "demo rate limit" }, { status: 429 });
        const request_id = randomUUID();
        issued.add(request_id);
        const response_url = `${url.origin}/google/nano-banana-2.1/requests/${request_id}`;
        return Response.json({ request_id, response_url, status_url: `${response_url}/status` });
      }
      const requestId = url.pathname.split("/")[4];
      assert.equal(issued.has(requestId), true);
      if (url.pathname.endsWith("/status")) return Response.json({ status: "COMPLETED" });
      return Response.json({ images: [{ url: "https://v3b.fal.media/files/b/testing/art.jpg" }], usage });
    }
    if (url.hostname === "rest.fal.ai") return Response.json({ token: "fake-private-cdn-token" });
    if (url.hostname === "v3b.fal.media") return new Response(publishableArt.buffer, { headers: { "Content-Type": "image/jpeg" } });
    throw new Error("Unexpected request in paid worker test");
  });
  await assert.rejects(advanceJob(job), { message: "order_not_paid" });
  assert.equal(stories + tries, 0);
  paid = true;
  if (fromMovie) {
    assert.equal((await advanceJob(job)).delaySeconds,20);
    assert.equal(stories + tries,0);
    hasScreenplay = true;
  }
  for (let step = 0; step < 50; step += 1) {
    try {
      const result = await advanceJob(job);
      if (result.comic) {
        assert.equal(result.stage, "completed");
        assert.equal(result.progress, 100);
        assert.equal(result.comic.pages.length, count);
        if (fromMovie) assert.equal(result.comic.title, "Le petit canard");
        assert.ok(artefacts.has(result.comic.share_square_path) && artefacts.has(result.comic.share_story_path));
        const pdf = await PDFDocument.load(artefacts.get(result.comic.pdf_path)!);
        assert.equal(pdf.getPageCount(), count + 1);
        assert.equal(stories, 1);
        assert.equal(issued.size, count + 1);
        assert.equal(tries, count + 2);
        assert.ok(onceRejected);
        return;
      }
      job = { ...job, stage: result.stage, state: result.state, progress: result.progress, run_token: randomUUID() };
    } catch (error) {
      if (!(error instanceof GenerationError) || error.code !== "image_submission_rejected" || !error.retryable || onceRejected) throw error;
      onceRejected = true;
    }
  }
  assert.fail("paid generation should complete from stored stage checkpoints");
});

test("cron authenticates before claiming work and settles generation and photo cleanup independently", async (t) => {
  environment(t, {
    CRON_SECRET: "cron-integration-test", NEXT_PUBLIC_SUPABASE_URL: "https://database.invalid", SUPABASE_SERVICE_ROLE_KEY: "fake-service-key",
    FAL_KEY: "fake-fal-key", FAL_PREVIEW_MODEL: "google/nano-banana-2.1/edit", OPENAI_API_KEY: "fake-openai-key", RESEND_API_KEY: "",
    GENERATION_MAX_CONCURRENCY: "2",
  });
  const projectId = randomUUID();
  const inputPhoto = `${projectId}/photo.jpg`;
  const job: GenerationJob = {
    id: randomUUID(), kind: "preview", project_id: projectId, stage: "pending", state: {},
    order_item_id: null, progress: 0, failures: 0, deadline_at: new Date(Date.now() + 60_000).toISOString(),
    run_token: randomUUID(), budget_cents: 20, estimated_cents: 0,
  };
  let requests = 0;
  let claims = 0;
  let generationSettled = false;
  let removed = false;
  let photosSettled = false;
  let abandoned = false;
  // Exercise the ten-minute cleanup branch even when run between ticks.
  const now = Math.floor(Date.now() / 600_000) * 600_000;
  t.mock.method(Date, "now", () => now);
  t.mock.method(globalThis, "fetch", async (input: URL | RequestInfo, init?: RequestInit) => {
    const request = new Request(input, init);
    const url = new URL(request.url);
    requests += 1;
    assert.equal(url.hostname, "database.invalid");
    switch (url.pathname) {
      case "/rest/v1/app_settings": return Response.json({ generation_paused: false });
      case "/rest/v1/analytics_events": return Response.json(request.method === "POST" ? { id: 42 } : []);
      case "/rest/v1/rate_limit_windows": return Response.json([]);
      case "/rest/v1/rpc/claim_generation_jobs": {
        const args = await request.json();
        assert.equal(args.p_limit, 2);
        assert.equal(args.p_concurrency, 2);
        assert.equal(args.p_lease_seconds, 115);
        return Response.json(claims++ === 0 ? [job] : []);
      }
      case "/rest/v1/rpc/finish_generation_job": {
        const args = await request.json();
        assert.equal(args.p_run_token, job.run_token);
        assert.equal(args.p_stage, "character");
        assert.equal(args.p_preview, null);
        generationSettled = true;
        return Response.json(true);
      }
      case "/rest/v1/rpc/claim_photo_cleanup": return Response.json([{ project_id: projectId, paths: [inputPhoto] }]);
      case "/storage/v1/object/list/pawstory-private": {
        assert.equal((await request.json()).prefix,"film-references");
        const old = new Date(now - 90_000_000).toISOString();
        return Response.json([{name:"700.jpg",created_at:old},{name:"701.jpg",created_at:new Date(now).toISOString()},
          {name:"some-other-file.jpg",created_at:old},{name:"702.jpg",created_at:null}]);
      }
      case "/storage/v1/object/pawstory-private": {
        assert.equal(request.method, "DELETE");
        const deletion = await request.json();
        if (deletion.prefixes[0] === "film-references/700.jpg") {
          assert.deepEqual(deletion.prefixes,["film-references/700.jpg"]);
          abandoned = true;
          return Response.json([]);
        }
        assert.deepEqual(deletion, { prefixes: [inputPhoto] });
        removed = true;
        return Response.json([]);
      }
      case "/rest/v1/rpc/finish_photo_cleanup": {
        assert.ok(removed);
        photosSettled = true;
        return Response.json(true);
      }
      case "/rest/v1/rpc/cleanup_database_ephemera": return new Response(null, { status: 204 });
    }
    throw new Error("Unexpected request in cron test");
  });
  const address = "https://storefront.invalid/api/cron";
  assert.equal((await runCron(new Request(`${address}?secret=cron-integration-test`))).status, 401);
  assert.equal(requests, 0);
  const response = await runCron(new Request(address, { headers: { Authorization: "Bearer cron-integration-test" } }));
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "private, no-store");
  assert.deepEqual(await response.json(), { ok: true, processed: 1 });
  assert.ok(generationSettled && photosSettled && abandoned);
});
