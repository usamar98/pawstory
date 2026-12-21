import { adminSession } from "@/lib/server/admin";
import { prepareComicOrder } from "@/lib/server/comic-order";
import { bookBudgetRpc } from "@/lib/server/ai-budget";
import { adminComicSchema } from "@/lib/server/input";
import { assertOrigin, errorResponse, noStore, readJson, RequestError } from "@/lib/server/security";

export async function POST(request: Request) {
  try {
    assertOrigin(request);
    const admin = await adminSession();
    if (!admin) throw new RequestError("adminRequired", 403);
    const parsed = adminComicSchema.safeParse(await readJson(request, 2500));
    if (!parsed.success) throw new RequestError("invalid", 422);

    const { projectId, tier } = parsed.data;
    const { locale, market, items, controls, ownerHash } = await prepareComicOrder("admin-test", parsed.data);
    const order = await bookBudgetRpc<{ result: string; order_id?: string }>("create_admin_test_comic", {
      p_project_id: projectId, p_session_hash: ownerHash, p_admin_email: admin.email, p_tier: tier,
      p_catalog_cents: market[tier], p_currency: market.currency, p_items: items,
    }, controls);
    if (order.result === "conflict") throw new RequestError("checkoutActive", 409);
    if (order.result === "budget") throw new RequestError("adminBudget", 429);
    if (!order.order_id) throw new RequestError("unavailable", 503);
    return noStore({ url: `/${locale}/orders/${order.order_id}` });
  } catch (error) { return errorResponse(error); }
}
