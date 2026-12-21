import "server-only";
import { isTierListed, tiers } from "@/lib/core";
import { adminSession } from "./admin";
import { isToken, RequestError, scopedToken } from "./security";

// The identifier keeps browser drafts separate per founder and plan. It never
// grants access on its own. Check the live founder cookie on submits and polls.
export async function adminVideoPlans() {
  const admin = await adminSession();
  if (!admin) return [];
  return tiers.filter(isTierListed).map(tier => ({
    tier, id: scopedToken("admin-video:" + tier, admin.email),
  }));
}

export async function requireAdminVideo(id: string) {
  const plan = isToken(id) && (await adminVideoPlans()).find(test => test.id === id);
  if (!plan) throw new RequestError("adminRequired", 403);
  return plan.tier;
}
