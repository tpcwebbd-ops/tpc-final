/*
|-----------------------------------------
| setting up route.ts for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
| @copyright: Toufiquer, 21 December, 2026
|-----------------------------------------
*/

import { auth } from "@/app/api/lib/auth";
import { authorizeDashboardRequest } from "@/app/api/lib/dashboard-authorization";
import { BillingError, listBatchBills, saveBatchBill } from "@/lib/services/billing";

function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
}

async function billing(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session) return json({ error: "Sign in required." }, 401);
    const access = await authorizeDashboardRequest(session, "/api/dashboard/billing-and-report/v1", request.method);
    if (!access.allowed) return json({ error: access.state.message ?? "Access denied." }, 403);
    if (request.method === "GET") return json({ items: await listBatchBills() });
    const body = await request.json().catch(() => null);
    return json({ item: await saveBatchBill(body, request.method) }, request.method === "POST" ? 201 : 200);
  } catch (error) {
    if (error instanceof BillingError) return json({ error: error.message }, error.status);
    console.error("Batch billing operation failed", error);
    return json({ error: "Unable to complete the billing request. Refresh and try again." }, 500);
  }
}

export { billing as GET, billing as POST, billing as PATCH };
