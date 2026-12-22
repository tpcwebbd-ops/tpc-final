/*
|-----------------------------------------
| setting up enrollment review API
|-----------------------------------------
*/
import { auth } from "@/app/api/lib/auth";
import { getDashboardAccessState } from "@/app/api/lib/dashboard-authorization";
import { authorizeMcqAdmin, mcqError, mcqJson } from "@/app/api/lib/mcq-exam-access";
import { dashboardCan } from "@/lib/dashboard/permissions";
import { batchEnrollmentRequests, listEnrollmentRequests, reviewEnrollment } from "@/lib/services/enrollment";

export async function GET(request: Request) {
  try {
    const denied = await authorizeMcqAdmin(request); if (denied) return denied;
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session) return mcqJson({ error: "Sign in required." }, 401);
    const state = await getDashboardAccessState(session);
    if (!dashboardCan({ ...state, bypassed: false }, "/dashboard/assessment", "read")) return mcqJson({ error: "Assessment read permission is required." }, 403);
    const params = new URL(request.url).searchParams;
    if (params.get("all") === "true") return mcqJson(await listEnrollmentRequests(Number(params.get("page") ?? 1), Number(params.get("pageSize") ?? 10), params.get("status") ?? ""));
    return mcqJson(await batchEnrollmentRequests(params.get("batchId") || ""));
  } catch (error) { return mcqError(error); }
}
export async function PATCH(request: Request) {
  try {
    const denied = await authorizeMcqAdmin(request); if (denied) return denied;
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session) return mcqJson({ error: "Sign in required." }, 401);
    const state = await getDashboardAccessState(session);
    if (!dashboardCan({ ...state, bypassed: false }, "/dashboard/assessment", "update")) return mcqJson({ error: "Assessment update permission is required." }, 403);
    const body = await request.json();
    await reviewEnrollment(body?.batchId, body?.userId, body?.decision, session.user.id);
    return mcqJson({ success: true });
  } catch (error) { return mcqError(error); }
}
