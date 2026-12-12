import { z } from "zod";
import { locales, styles, themes, tiers } from "@/lib/core";
import { privateServicesReady } from "@/lib/server/config";
import { db } from "@/lib/server/db";
import { attributionSchema } from "@/lib/server/input";
import { assertOrigin, errorResponse, ipHash, noStore, rateLimit, readJson, session } from "@/lib/server/security";

const eventSchema = z.object({
  event: z.enum(["landing_viewed", "creation_started", "photo_uploaded", "theme_selected", "pricing_viewed", "checkout_started", "social_share"]),
  locale: z.enum(locales),
  attribution: attributionSchema,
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
    const country = process.env.VERCEL ? request.headers.get("x-vercel-ip-country") ?? undefined : undefined;
    const { error } = await db().from("analytics_events").insert({
      locale: event.data.locale, event_name: event.data.event, session_hash: visitor ?? null,
      attribution: { ...event.data.attribution, country }, properties: event.data.properties,
    });
    if (error) throw error;
    return new Response(null, { status: 204 });
  } catch (error) { return errorResponse(error); }
}
