import { randomUUID } from "node:crypto";
import { z } from "zod";
import { locales, styles, themes, tiers } from "@/lib/core";
import { privateServicesReady } from "@/lib/server/config";
import { db } from "@/lib/server/db";
import { comicIntent } from "@/lib/marketing/landing-paths";
import { metaSettings, metaVisitor, sendMeta } from "@/lib/server/meta";
import { getOwnedPreview } from "@/lib/server/preview";
import { attributionSchema } from "@/lib/server/input";
import { assertOrigin, errorResponse, ipHash, noStore, rateLimit, readJson, session } from "@/lib/server/security";

const eventSchema = z.object({
  event: z.enum(["landing_viewed", "creation_started", "photo_uploaded", "theme_selected", "pricing_viewed", "cover_ready", "checkout_started", "social_share"]),
  locale: z.enum(locales),
  attribution: attributionSchema,
  path: z.string().max(150).optional(), projectId: z.uuid().optional(),
  properties: z.object({
    theme: z.enum(themes).optional(), style: z.enum(styles).optional(), tier: z.enum(tiers).optional(),
    channel: z.enum(["copy", "facebook", "whatsapp", "publish"]).optional(),
  }),
});

export async function POST(request: Request) {
  try {
    assertOrigin(request);
    if (!privateServicesReady() || !/(?:^|;\s*)pawstory_consent=(?:analytics|marketing)(?:;|$)/.test(request.headers.get("cookie") ?? "")) {
      return new Response(null, { status: 204 });
    }
    const event = eventSchema.safeParse(await readJson(request, 4000));
    if (!event.success) return noStore({ error: "invalid" }, 422);
    await rateLimit(`analytics:${ipHash(request)}`, 120, 60);
    const visitor = await session(true);
    const { event: name, locale, path, projectId } = event.data;
    if (name === "cover_ready") {
      const item = projectId && await getOwnedPreview(projectId);
      if (!item || item.status !== "completed" || !item.cover_path || item.project.locale !== locale) return noStore({ error: "invalid" }, 422);
    }
    const country = process.env.VERCEL ? request.headers.get("x-vercel-ip-country") ?? undefined : undefined;
    const { error } = await db().from("analytics_events").insert({
      locale, event_name: name, session_hash: visitor ?? null,
      ...(name === "cover_ready" && { project_id: projectId, dedupe_key: "cover_ready:" + projectId }),
      attribution: { ...event.data.attribution, country }, properties: event.data.properties,
    });
    if (error?.code === "23505") return new Response(null, { status: 204 });
    if (error) throw error;
    const person = metaVisitor(request);
    const meta = metaSettings();
    if (person && meta) {
      if (name === "landing_viewed" && path && comicIntent(locale, path)) {
        const id = randomUUID();
        if (meta.mode === "live") return noStore({ pixel: meta.pixel, id });
        await sendMeta({ name: "ViewContent", visitor: person, locale, path, id });
      }
      const step = name === "photo_uploaded" ? "PhotoAdded" : name === "cover_ready" ? "CoverReady"
        : name === "checkout_started" ? "InitiateCheckout" : undefined;
      if (step) await sendMeta({ name: step, visitor: person, locale });
    }
    return new Response(null, { status: 204 });
  } catch (error) { return errorResponse(error); }
}

export async function DELETE(request: Request) {
  try {
    assertOrigin(request);
    if (privateServicesReady()) {
      const visitor = await session();
      if (visitor) {
        const { error } = await db().from("analytics_events").delete().in("event_name", ["meta_checkout", "meta_sending"]).eq("session_hash", visitor);
        if (error) throw error;
      }
    }
    return new Response(null, { status: 204 });
  } catch (error) { return errorResponse(error); }
}
