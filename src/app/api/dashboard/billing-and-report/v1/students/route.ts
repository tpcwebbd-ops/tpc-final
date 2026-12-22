/*
|-----------------------------------------
| setting up private student billing API for the App
| @author: Codex
|-----------------------------------------
*/
import { auth } from "@/app/api/lib/auth";
import { authorizeDashboardRequest } from "@/app/api/lib/dashboard-authorization";
import { BillingError } from "@/lib/services/billing";
import { listStudentBills, mutateStudentBill } from "@/lib/services/student-billing";

const json = (value: unknown, status = 200) => Response.json(value, { status, headers: { "Cache-Control": "private, no-store" } });
async function billing(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session) return json({ error: "Sign in required." }, 401);
    const access = await authorizeDashboardRequest(session, "/api/dashboard/billing-and-report/v1", request.method);
    if (!access.allowed) return json({ error: access.state.message ?? "Access denied." }, 403);
    if (request.method === "GET") return json({ items: await listStudentBills() });
    return json({ item: await mutateStudentBill(await request.json().catch(() => null), request.method) });
  } catch (error) {
    if (error instanceof BillingError) return json({ error: error.message }, error.status);
    console.error("Student billing operation failed", error);
    return json({ error: "Could not complete billing. Refresh and try again." }, 500);
  }
}
export { billing as GET, billing as POST, billing as PATCH, billing as DELETE };
