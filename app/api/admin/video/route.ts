import { adminVideoPlans } from "@/lib/server/admin-video";
import { errorResponse, noStore } from "@/lib/server/security";

// The marketing page stays static. Only a signed-in founder gets test plans.
export async function GET() {
  try {
    return noStore({ tests: await adminVideoPlans() });
  } catch (error) { return errorResponse(error); }
}
