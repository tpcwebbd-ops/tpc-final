/*
|-----------------------------------------
| setting up private student account linking
|-----------------------------------------
*/
import { auth } from "@/app/api/lib/auth";
import { getDashboardAccessState } from "@/app/api/lib/dashboard-authorization";
import { authorizeMcqAdmin, mcqError, mcqJson } from "@/app/api/lib/mcq-exam-access";
import { dashboardCan } from "@/lib/dashboard/permissions";
import { linkStudentAccount } from "@/lib/services/student-classes";

export async function PATCH(request: Request) {
  try {
    const denied = await authorizeMcqAdmin(request);
    if (denied) return denied;
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session) return mcqJson({ error: "Sign in required." }, 401);
    const state = await getDashboardAccessState(session);
    if (!dashboardCan({ ...state, bypassed: false }, "/dashboard/assessment", "update")) return mcqJson({ error: "Assessment update permission is required." }, 403);
    const body = await request.json();
    if (typeof body?.batchId !== "string" || typeof body?.studentId !== "string" || typeof body?.email !== "string" || (body.action !== "link" && body.action !== "unlink")) return mcqJson({ error: "Invalid request." }, 400);
    await linkStudentAccount(body.batchId, body.studentId, body.email, session.user.id, body.action === "unlink");
    return mcqJson({ success: true });
  } catch (error) { return mcqError(error); }
}
