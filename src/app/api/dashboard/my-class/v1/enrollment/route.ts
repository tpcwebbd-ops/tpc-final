/*
|-----------------------------------------
| setting up student enrollment requests API
|-----------------------------------------
*/
import { auth } from "@/app/api/lib/auth";
import { authorizeDashboardRequest } from "@/app/api/lib/dashboard-authorization";
import { mcqError, mcqJson } from "@/app/api/lib/mcq-exam-access";
import { requestEnrollment } from "@/lib/services/enrollment";

export async function POST(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session) return mcqJson({ error: "Sign in required." }, 401);
    const access = await authorizeDashboardRequest(session, "/api/dashboard/my-class/v1", "GET");
    if (!access.allowed) return mcqJson({ error: "Access denied." }, 403);
    const body = await request.json().catch(() => null);
    await requestEnrollment({ id: session.user.id, email: session.user.email, emailVerified: session.user.emailVerified }, body?.batchId, body);
    return mcqJson({ success: true }, 201);
  } catch (error) { return mcqError(error); }
}
