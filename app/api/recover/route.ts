import { z } from "zod";
import { baseLocale, locales } from "@/lib/core";
import { privateServicesReady, setting } from "@/lib/server/config";
import { db } from "@/lib/server/db";
import { recoverySchema } from "@/lib/server/input";
import { assertOrigin, errorResponse, ipHash, isToken, keyedHash, noStore, orderForToken, rateLimit, readJson, rememberOrderToken, RequestError } from "@/lib/server/security";

const tokenInput = z.object({ locale: z.enum(locales), token: z.string() });

export async function POST(request: Request) {
  try {
    assertOrigin(request);
    if (!privateServicesReady() || !setting("RESEND_API_KEY")) throw new RequestError("unavailable", 503);
    const payload = await readJson(request, 1000);
    const ip = ipHash(request);
    const link = tokenInput.safeParse(payload);
    if (link.success) {
      await rateLimit(`recovery-token:${ip}`, 40, 300);
      const { token, locale } = link.data;
      if (!isToken(token)) throw new RequestError("notFound", 404);
      const id = await orderForToken(token);
      if (!id) throw new RequestError("notFound", 404);
      await rememberOrderToken(id, token);
      return noStore({ url: `/${locale}/orders/${id}` });
    }
    const recovery = recoverySchema.safeParse(payload);
    if (!recovery.success) throw new RequestError("invalid", 422);
    await rateLimit(`recover-ip:${ip}`, 10, 3600);
    await rateLimit(`recover-email:${keyedHash("email", recovery.data.email)}`, 3, 3600);
    const { error } = await db().from("order_recovery_requests").insert({
      ...recovery.data, locale: baseLocale(recovery.data.locale),
    });
    if (error) throw error;
    return noStore({ accepted: true }, 202);
  } catch (error) { return errorResponse(error); }
}
