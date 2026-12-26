import { z } from "zod";
import { baseLocale, locales, offers, styles, themes, tiers } from "@/lib/core";
import { regionalFields } from "@/lib/server/regional-locale";
import { privateServicesReady } from "@/lib/server/config";
import { db } from "@/lib/server/db";
import { marketingNavigation, marketingStep, metaVisitor } from "@/lib/server/meta";
import { getOwnedPreview } from "@/lib/server/preview";
import { attributionSchema } from "@/lib/server/input";
import { assertOrigin, errorResponse, ipHash, noStore, rateLimit, readJson, session } from "@/lib/server/security";

const eventSchema = z.object({
  event: z.enum(["pixel_navigation", "landing_viewed", "creation_started", "photo_uploaded", "theme_selected", "pricing_viewed", "cover_ready", "checkout_started", "social_share"]),
  locale: z.enum(locales),
  attribution: attributionSchema,
  navigationId: z.uuid().optional(),
  path: z.string().max(150).optional(), projectId: z.uuid().optional(),
  properties: z.object({
    theme: z.enum(themes).optional(), style: z.enum(styles).optional(), tier: z.enum(["short", ...tiers]).optional(), offer: z.enum(offers).optional(),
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
    const { event: name, locale, path, projectId, navigationId } = event.data;
    if (name === "pixel_navigation") {
      if (!metaVisitor(request)) return new Response(null, { status: 204 });
      if (!navigationId || !path) return noStore({ error: "invalid" }, 422);
      const events = await marketingNavigation(request, await session(), locale, path, navigationId, event.data.properties.offer, event.data.properties.tier);
      return noStore({ events });
    }
    const visitor = await session(true);
    if (name === "cover_ready") {
      const item = projectId && await getOwnedPreview(projectId);
      if (!item || item.status !== "completed" || !item.cover_path || item.project.locale !== locale) return noStore({ error: "invalid" }, 422);
    }
    const country = process.env.VERCEL ? request.headers.get("x-vercel-ip-country") ?? undefined : undefined;
    const { error } = await db().from("analytics_events").insert({
      locale: baseLocale(locale), event_name: name, session_hash: visitor ?? null,
      ...(name === "cover_ready" && { project_id: projectId, dedupe_key: "cover_ready:" + projectId }),
      attribution: { ...event.data.attribution, country }, properties: { ...event.data.properties, ...regionalFields(locale) },
    });
    if (error?.code === "23505") return new Response(null, { status: 204 });
    if (error) throw error;
    if (name === "cover_ready" && projectId && visitor) {
      const events = await marketingStep(request, visitor, locale, projectId, "CoverReady");
      if (events.length) return noStore({ events });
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
