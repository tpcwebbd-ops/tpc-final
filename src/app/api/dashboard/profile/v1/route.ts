/*
|-----------------------------------------
| setting up route.ts for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
| @copyright: Toufiquer, 14 August 2026
|-----------------------------------------
*/

import { rateLimitDistributed } from "@/app/api/lib/api-rate-limit";
import { auth } from "@/app/api/lib/auth";
import { authorizeDashboardRequest } from "@/app/api/lib/dashboard-authorization";
import { getProfile, parseProfileChanges, saveProfile } from "@/lib/services/profile";

export async function GET(request: Request) {
  const limited = await rateLimitDistributed(request, "dashboard-profile-api", 30, 60_000);
  if (limited) return limited;
  const activeSession = await auth.api.getSession({ headers: request.headers });
  if (!activeSession) return Response.json({ error: "Sign in required." }, { status: 401 });
  const authorization = await authorizeDashboardRequest(activeSession, "/api/dashboard/profile/v1", "GET");
  if (!authorization.allowed)
    return Response.json({ error: authorization.state.message ?? "Unauthorized." }, { status: 403 });
  const profile = await getProfile(activeSession.user);
  if (!profile) return Response.json({ error: "Profile unavailable. Please try again later." }, { status: 503 });
  return Response.json({ profile }, { headers: { "Cache-Control": "private, no-store" } });
}

export async function PATCH(request: Request) {
  const limited = await rateLimitDistributed(request, "dashboard-profile-api", 30, 60_000);
  if (limited) return limited;
  const activeSession = await auth.api.getSession({ headers: request.headers });
  if (!activeSession) return Response.json({ error: "Sign in required." }, { status: 401 });
  const authorization = await authorizeDashboardRequest(activeSession, "/api/dashboard/profile/v1", "PATCH");
  if (!authorization.allowed)
    return Response.json({ error: authorization.state.message ?? "Unauthorized." }, { status: 403 });
  const changes = parseProfileChanges(await request.json().catch(() => null));
  if (typeof changes === "string") return Response.json({ error: changes }, { status: 400 });
  const saved = await saveProfile(activeSession.user.id, changes);
  if (!saved) return Response.json({ error: "Profile not found." }, { status: 404 });
  return Response.json({ profile: changes });
}
