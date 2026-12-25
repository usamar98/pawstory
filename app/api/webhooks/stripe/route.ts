import { queuePaidReceipt } from "@/lib/server/meta";
import type Stripe from "stripe";
import { setting } from "@/lib/server/config";
import { db, rpc } from "@/lib/server/db";
import { errorResponse, isId, noStore, RequestError } from "@/lib/server/security";
import { stripeClient, stripeEvent } from "@/lib/server/stripe";

export const runtime = "nodejs";
export const maxDuration = 30;

function providerId(value: string | { id: string } | null | undefined) { return typeof value === "string" ? value : value?.id ?? null; }

async function record(event: Stripe.Event, values: {
  orderId: string; outcome: "paid" | "pending" | "failed" | "refunded"; sessionId: string | null;
  intentId: string | null; currency: string | null; subtotal?: number | null; total?: number | null;
  tax?: number | null; refund?: number | null; email?: string | null;
}) {
  await rpc<string>("record_stripe_event", {
    p_event_id: event.id, p_event_type: event.type, p_outcome: values.outcome, p_order_id: values.orderId,
    p_session_id: values.sessionId, p_payment_intent_id: values.intentId, p_currency: values.currency,
    p_subtotal_cents: values.subtotal ?? null, p_total_cents: values.total ?? null, p_tax_cents: values.tax ?? null,
    p_refund_cents: values.refund ?? null, p_email: values.email?.toLowerCase() ?? null,
  });
}

async function applyPayment(event: Stripe.Event, checkout: Stripe.Checkout.Session) {
  const orderId = checkout.metadata?.order_id;
  if (!isId(orderId) || checkout.mode !== "payment" || checkout.client_reference_id !== orderId) return;
  const failed = event.type === "checkout.session.async_payment_failed" || event.type === "checkout.session.expired";
  const paid = !failed && checkout.payment_status === "paid";
  if (event.type === "checkout.session.async_payment_succeeded" && !paid) throw new Error("Unsettled payment success");
  await record(event, {
    outcome: failed ? "failed" : paid ? "paid" : "pending", orderId, sessionId: checkout.id,
    intentId: providerId(checkout.payment_intent), subtotal: checkout.amount_subtotal, currency: checkout.currency,
    total: checkout.amount_total, tax: checkout.total_details?.amount_tax,
    email: checkout.customer_details?.email,
  });
  // Only a committed, verified payment can wake delivery. The worker
  // independently checks the durable order and owns all retries.
  if (paid) {
    await queuePaidReceipt(orderId).catch(() => console.warn("Marketing delivery deferred"));
  }
  const intentId = providerId(checkout.payment_intent);
  if (paid && intentId) {
    const intent = await stripeClient().paymentIntents.retrieve(intentId, { expand: ["latest_charge.balance_transaction"] });
    if (intent.latest_charge && typeof intent.latest_charge !== "string") await applyFee(intent.latest_charge);
  }
}

async function applyFee(charge: Stripe.Charge) {
  const intentId = providerId(charge.payment_intent);
  const transaction = charge.balance_transaction;
  if (!intentId || !transaction || !charge.paid || charge.status !== "succeeded") return;
  const orderId = charge.metadata.order_id;
  if (!isId(orderId)) return;
  const balance = typeof transaction === "string" ? await stripeClient().balanceTransactions.retrieve(transaction) : transaction;
  if (balance.currency !== charge.currency || balance.fee < 0) return;
  const { error } = await db().from("orders").update({ payment_fee_cents: balance.fee })
    .eq("id", orderId).eq("stripe_payment_intent_id", intentId).eq("currency", balance.currency).not("paid_at", "is", null);
  if (error) throw error;
}

async function applyRefund(event: Stripe.Event, refund: Stripe.Refund) {
  const intentId = providerId(refund.payment_intent);
  if (!intentId || refund.status !== "succeeded") return;
  const stripe = stripeClient();
  const { data: known, error } = await db().from("orders").select("id,stripe_session_id,total_cents")
    .eq("stripe_payment_intent_id", intentId).maybeSingle();
  if (error) throw error;
  let orderId = known?.id as string | undefined;
  let sessionId = known?.stripe_session_id as string | undefined;
  let checkout: Stripe.Checkout.Session | undefined;
  if (!orderId || !sessionId) {
    const { data: sessions } = await stripe.checkout.sessions.list({ payment_intent: intentId, limit: 1 });
    checkout = sessions[0];
    orderId = checkout?.metadata?.order_id;
    sessionId = checkout?.id;
    if (!checkout || checkout.mode !== "payment" || checkout.client_reference_id !== orderId) return;
  } else if (known?.total_cents == null) {
    checkout = await stripe.checkout.sessions.retrieve(sessionId);
    if (providerId(checkout.payment_intent) !== intentId || checkout.metadata?.order_id !== orderId) return;
  }
  if (!isId(orderId) || !sessionId) return;
  let refunded = 0;
  for await (const entry of stripe.refunds.list({ payment_intent: intentId, limit: 100 })) {
    if (entry.status === "succeeded") refunded += entry.amount;
  }
  if (!refunded) throw new Error("Stripe refund not visible");
  await record(event, {
    outcome: "refunded", orderId, sessionId, intentId, currency: refund.currency, refund: refunded,
    subtotal: checkout?.amount_subtotal, total: checkout?.amount_total, tax: checkout?.total_details?.amount_tax,
  });
}

export async function POST(request: Request) {
  const signature = request.headers.get("stripe-signature");
  const secret = setting("STRIPE_WEBHOOK_SECRET");
  if (!signature || !secret || !setting("STRIPE_SECRET_KEY")) return noStore({ error: "unauthorized" }, 400);
  if (Number(request.headers.get("content-length")) > 1_000_000) return noStore({ error: "invalid" }, 413);
  let event: Stripe.Event;
  try { event = stripeEvent(stripeClient(), await request.text(), signature, secret); }
  catch { return noStore({ error: "unauthorized" }, 400); }
  if (event.livemode !== /^(sk|rk)_live_/.test(setting("STRIPE_SECRET_KEY"))) return noStore({ error: "unauthorized" }, 400);
  try {
    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded":
      case "checkout.session.async_payment_failed":
      case "checkout.session.expired":
        await applyPayment(event, event.data.object);
        break;
      case "refund.created":
      case "refund.updated":
        await applyRefund(event, event.data.object);
        break;
      case "charge.updated":
        await applyFee(event.data.object);
        break;
      default: break;
    }
    return noStore({ received: true });
  } catch (error) {
    if (error instanceof RequestError) return noStore({ error: error.code }, error.status);
    return errorResponse(error);
  }
}
