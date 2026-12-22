/*
|-----------------------------------------
| setting up protected assessment class files API for the App
| @author: Codex
|-----------------------------------------
*/
import { authorizeMcqAdmin, mcqError, mcqJson } from "@/app/api/lib/mcq-exam-access";
import { McqExamError } from "@/lib/dashboard/mcq-exams";
import { createBatchClass, downloadBatchClassPdf, listBatchClasses, removeBatchClass, removeBatchClassPdf, renameBatchClass, uploadBatchClassPdf } from "@/lib/services/mcq-class-files";

export const runtime = "nodejs";
export async function GET(request: Request) {
  try {
    const denied = await authorizeMcqAdmin(request); if (denied) return denied;
    const params = new URL(request.url).searchParams;
    const batchId = params.get("batchId") || "";
    const classId = params.get("classId");
    const fileId = params.get("fileId");
    if (classId && fileId) {
      const { pdf, bytes } = await downloadBatchClassPdf(batchId, classId, fileId);
      const name = encodeURIComponent(pdf.name).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
      const disposition = params.get("view") === "inline" ? "inline" : "attachment";
      return new Response(new Uint8Array(bytes), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `${disposition}; filename="document.pdf"; filename*=UTF-8''${name}`, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
    }
    return mcqJson(await listBatchClasses(batchId));
  } catch (error) { return mcqError(error); }
}
export async function POST(request: Request) {
  try {
    const denied = await authorizeMcqAdmin(request); if (denied) return denied;
    if (request.headers.get("content-type")?.startsWith("multipart/form-data")) {
      const length = Number(request.headers.get("content-length") || 0);
      if (length > 8 * 1024 * 1024 + 65536) throw new McqExamError(400, "Choose a PDF file up to 8 MB.");
      const limit = 8 * 1024 * 1024 + 65536;
      const reader = request.body?.getReader();
      if (!reader) throw new McqExamError(400, "Choose a PDF file.");
      const chunks: Uint8Array[] = [];
      let total = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        total += value.length;
        if (total > limit) { await reader.cancel(); throw new McqExamError(400, "Choose a PDF file up to 8 MB."); }
        chunks.push(value);
      }
      const payload = new Uint8Array(total);
      let offset = 0;
      for (const chunk of chunks) { payload.set(chunk, offset); offset += chunk.length; }
      const form = await new Request(request.url, { method: "POST", headers: { "Content-Type": request.headers.get("content-type")! }, body: payload }).formData();
      return mcqJson(await uploadBatchClassPdf(String(form.get("batchId") || ""), String(form.get("classId") || ""), form.get("file") as File), 201);
    }
    const body = await request.json();
    return mcqJson(await createBatchClass(body.batchId, body.title, body.classDate, body.videoUrl), 201);
  } catch (error) { return mcqError(error); }
}
export async function PATCH(request: Request) {
  try {
    const denied = await authorizeMcqAdmin(request); if (denied) return denied;
    const body = await request.json(); await renameBatchClass(body.batchId, body.classId, body.title, body.classDate, body.videoUrl); return mcqJson({ success: true });
  } catch (error) { return mcqError(error); }
}
export async function DELETE(request: Request) {
  try {
    const denied = await authorizeMcqAdmin(request); if (denied) return denied;
    const body = await request.json();
    if (body.fileId) await removeBatchClassPdf(body.batchId, body.classId, body.fileId);
    else await removeBatchClass(body.batchId, body.classId);
    return mcqJson({ success: true });
  } catch (error) { return mcqError(error); }
}
