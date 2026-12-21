import "server-only";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { brandName, sessionOrigin } from "@/lib/brand";
import { oneDay, orderLinkDays, requireSetting } from "./config";
import { db, rpc } from "./db";
export { isId } from "@/lib/core";

const sessionCookie = "pawstory_session";
const privateHeaders = { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer", "X-Robots-Tag": "noindex, nofollow, noarchive" };
const cookieOptions = {
  httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: oneDay * orderLinkDays,
} as const;

export function noStore<T>(payload: T, status = 200) {
  return NextResponse.json(payload, { status, headers: privateHeaders });
}

export class RequestError extends Error {
  constructor(public code: string, public status: number) { super(code); }
}

export function errorResponse(error: unknown) {
  if (error instanceof RequestError) return noStore({ error: error.code }, error.status);
  console.error(brandName + " request failed", error instanceof Error ? error.name : "DatabaseError");
  return noStore({ error: "unavailable" }, 503);
}

export function assertOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const incoming = new URL(request.url).origin;
  const expected = process.env.NODE_ENV === "production" ? sessionOrigin(incoming) : incoming;
  if (origin !== expected) throw new RequestError("unauthorized", 403);
}

export async function readJson(request: Request, maxBytes = 12_000): Promise<unknown> {
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    throw new RequestError("invalid", 400);
  }
  const stream = request.body?.getReader();
  if (!stream) throw new RequestError("invalid", 400);
  let text = "";
  let size = 0;
  const decoder = new TextDecoder();
  for (;;) {
    const { done, value } = await stream.read();
    if (done) break;
    size += value.length;
    if (size > maxBytes) {
      await stream.cancel();
      throw new RequestError("invalid", 413);
    }
    text += decoder.decode(value, { stream: true });
  }
  try { return JSON.parse(text + decoder.decode()) as unknown; }
  catch { throw new RequestError("invalid", 400); }
}

export function randomToken() { return randomBytes(32).toString("base64url"); }
export function tokenHash(value: string) { return createHash("sha256").update(value).digest("hex"); }
export function keyedHash(purpose: string, value: string) {
  return createHmac("sha256", requireSetting("SESSION_SECRET")).update(purpose).update("\u0000").update(value).digest("hex");
}
export function scopedToken(purpose: string, value: string) {
  return Buffer.from(keyedHash(purpose, value), "hex").toString("base64url");
}
export function isToken(value: unknown): value is string { return typeof value === "string" && /^[\w-]{43}$/.test(value); }

export function secretEquals(value: string, expected: string) {
  if (!expected) return false;
  return timingSafeEqual(Buffer.from(tokenHash(value), "hex"), Buffer.from(tokenHash(expected), "hex"));
}

export function ipHash(request: Request) {
  // Vercel overwrites this header. Without a trusted proxy all unproven IPs share one budget.
  const ip = process.env.VERCEL ? request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() : "";
  return keyedHash("ip", ip || "unresolved");
}

export async function session(create = false) {
  const jar = await cookies();
  let token = jar.get(sessionCookie)?.value;
  if (!isToken(token)) {
    if (!create) return undefined;
    token = randomToken();
    jar.set(sessionCookie, token, cookieOptions);
  }
  return tokenHash(token);
}

export async function rateLimit(key: string, limit: number, windowSeconds: number, code = "limited") {
  if (!await rpc<boolean>("take_rate_limit", { p_key: key, p_limit: limit, p_window_seconds: windowSeconds })) {
    throw new RequestError(code, 429);
  }
}

export async function issueOrderToken(orderId: string, purpose?: string) {
  const token = purpose ? scopedToken(purpose, orderId) : randomToken();
  const { error } = await db().from("order_access_tokens").upsert({
    token_hash: tokenHash(token), order_id: orderId,
    expires_at: new Date(Date.now() + oneDay * orderLinkDays * 1000).toISOString(),
  }, { onConflict: "token_hash", ignoreDuplicates: true });
  if (error) throw error;
  return token;
}

export async function orderForToken(token: unknown, orderId?: string) {
  if (!isToken(token)) return undefined;
  let query = db().from("order_access_tokens").select("order_id,expires_at")
    .eq("token_hash", tokenHash(token)).gt("expires_at", new Date().toISOString());
  if (orderId) query = query.eq("order_id", orderId);
  const { data, error } = await query.maybeSingle();
  if (error) throw error;
  return data?.order_id as string | undefined;
}

export async function rememberOrderToken(orderId: string, token: string) {
  (await cookies()).set(`pawstory_order_${orderId}`, token, cookieOptions);
}

// A test preview belongs to this founder on this browser. The database counts
// daily previews per owner, so this scope also isolates it from customer quotas.
export function adminPreviewOwner(hash: string, email: string, projectId: string) {
  return keyedHash("admin-preview-owner", JSON.stringify([hash, email, projectId.toLowerCase()]));
}

export async function mayViewOrder(orderId: string, sessionHash: string, adminEmail?: string, projectId?: string) {
  const activeSession = await session();
  if (activeSession && secretEquals(activeSession, sessionHash)) return true;
  if (activeSession && adminEmail && projectId && secretEquals(adminPreviewOwner(activeSession, adminEmail, projectId), sessionHash)) return true;
  const token = (await cookies()).get(`pawstory_order_${orderId}`)?.value;
  return Boolean(await orderForToken(token, orderId));
}

export function privateRedirect(url: string) {
  return new NextResponse(null, { status: 303, headers: { ...privateHeaders, Location: url } });
}
