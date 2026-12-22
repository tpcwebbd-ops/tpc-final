/*
|-----------------------------------------
| setting up private profile billing access for the App
| @author: Codex
|-----------------------------------------
*/
import { rateLimitDistributed } from "@/app/api/lib/api-rate-limit";
import { auth } from "@/app/api/lib/auth";
import { authorizeDashboardRequest } from "@/app/api/lib/dashboard-authorization";
import { getProfileBilling } from "@/lib/services/profile-billing";

const json = (value: unknown, status = 200) => Response.json(value, { status, headers: { "Cache-Control": "private, no-store" } });
export async function GET(request: Request) {
  const limited = await rateLimitDistributed(request, "profile-billing-api", 30, 60_000);
  if (limited) return limited;
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return json({ error: "Sign in required." }, 401);
  const access = await authorizeDashboardRequest(session, "/api/dashboard/profile/v1", "GET");
  if (!access.allowed) return json({ error: access.state.message ?? "Access denied." }, 403);

  try {
    return json(await getProfileBilling(session.user.id));
  } catch (error) {
    console.error("Profile billing lookup failed", error);
    return json({ error: "Could not load billing. Please try again." }, 500);
  }
}
