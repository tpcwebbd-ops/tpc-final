/*
|-----------------------------------------
| setting up student class PDF access
|-----------------------------------------
*/
import { auth } from "@/app/api/lib/auth";
import { authorizeDashboardRequest } from "@/app/api/lib/dashboard-authorization";
import { mcqError, mcqJson } from "@/app/api/lib/mcq-exam-access";
import { linkedStudentPdf } from "@/lib/services/student-classes";

export async function GET(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session) return mcqJson({ error: "Sign in required." }, 401);
    const access = await authorizeDashboardRequest(session, "/api/dashboard/my-class/v1", "GET");
    if (!access.allowed) return mcqJson({ error: "Access denied." }, 403);
    const params = new URL(request.url).searchParams;
    const { pdf, bytes } = await linkedStudentPdf(session.user.id, params.get("batchId") || "", params.get("classId") || "", params.get("fileId") || "");
    const name = encodeURIComponent(pdf.name).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
    const disposition = params.get("download") === "1" ? "attachment" : "inline";
    return new Response(new Uint8Array(bytes), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `${disposition}; filename="document.pdf"; filename*=UTF-8''${name}`, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
  } catch (error) { return mcqError(error); }
}
