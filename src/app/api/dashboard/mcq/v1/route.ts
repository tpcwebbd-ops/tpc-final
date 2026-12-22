/*
|-----------------------------------------
| setting up protected MCQ management and examination result endpoints
|-----------------------------------------
*/

import { authorizeMcqAdmin, mcqError, mcqJson, mcqPage } from "@/app/api/lib/mcq-exam-access";
import { McqExamError, type McqExamKind, type McqExamStatus, type McqNameSort } from "@/lib/dashboard/mcq-exams";
import {
  assignMcqExam,
  deleteMcqExam,
  deleteMcqExamResult,
  getMcqExam,
  getMcqStudentReport,
  listMcqStudentContacts,
  listMcqStudents,
  listMcqExams,
  listMcqBatches,
  mcqAssessmentChoices,
  mcqBatchOptions,
  mcqBatchStudents,
  mcqDashboardSummary,
  mcqExamResult,
  mcqExamResults,
  mcqQuestionBank,
  mcqQuizOptions,
  moveMcqExam,
  saveMcqBatch,
  saveMcqBatchClassDays,
  saveMcqExam,
  updateMcqStudent,
} from "@/lib/services/mcq-exams";

export async function GET(request: Request) {
  try {
    const denied = await authorizeMcqAdmin(request);
    if (denied) return denied;
    const params = new URL(request.url).searchParams;
    const id = params.get("id");
    const sortValue = params.get("sort");
    if (sortValue && !["recent", "name-asc", "name-desc"].includes(sortValue))
      throw new McqExamError(400, "Invalid name sort order.");
    const sort = (sortValue || undefined) as McqNameSort | undefined;
    if (params.get("contacts") === "true")
      return mcqJson(await listMcqStudentContacts(mcqPage(params.get("page")), params.get("q") || undefined));
    if (params.get("students") === "true") {
      const mobile = params.get("mobile");
      return mcqJson(
        mobile
          ? await getMcqStudentReport(mobile)
          : await listMcqStudents(mcqPage(params.get("page")), params.get("q") || undefined, sort),
      );
    }
    if (params.get("batchStudents") === "true") return mcqJson(await mcqBatchStudents(params.get("batchId") || ""));
    if (params.get("summary") === "true") return mcqJson(await mcqDashboardSummary());
    if (params.get("batches") === "true") return mcqJson(await listMcqBatches(mcqPage(params.get("page")), sort));
    if (params.get("options") === "true") return mcqJson(await mcqBatchOptions());
    if (params.get("choices") === "true")
      return mcqJson(
        await mcqAssessmentChoices({
          kind: params.get("kind") as McqExamKind,
          page: mcqPage(params.get("page")),
          q: params.get("q") || undefined,
        }),
      );
    if (params.get("quizOptions") === "true") return mcqJson(await mcqQuizOptions());
    if (params.get("bank") === "true")
      return mcqJson(
        await mcqQuestionBank({
          id: id || undefined,
          excludeId: params.get("excludeId") || undefined,
          status: (params.get("status") || undefined) as McqExamStatus | undefined,
          q: params.get("q") || undefined,
          page: mcqPage(params.get("page")),
        }),
      );
    if (params.has("attemptId")) {
      if (!id) throw new McqExamError(400, "Provide an examination ID.");
      return mcqJson(await mcqExamResult(id, params.get("attemptId") || ""));
    }
    if (params.get("results") === "true")
      return mcqJson(
        await mcqExamResults(id || undefined, mcqPage(params.get("page")), {
          q: params.get("q") || undefined,
          from: params.get("from") || undefined,
          to: params.get("to") || undefined,
          batchId: params.get("batchId") || undefined,
          sort,
        }),
      );
    if (!id)
      return mcqJson(
        await listMcqExams(
          mcqPage(params.get("page")),
          params.get("batchId") || undefined,
          (params.get("kind") || undefined) as McqExamKind | undefined,
          sort,
        ),
      );
    return mcqJson(await getMcqExam(id));
  } catch (error) {
    return mcqError(error);
  }
}

async function save(request: Request, editing: boolean) {
  try {
    const denied = await authorizeMcqAdmin(request);
    if (denied) return denied;
    const body = await request.json().catch(() => null);
    const params = new URL(request.url).searchParams;
    if (params.get("contacts") === "true") {
      if (!editing) throw new McqExamError(400, "Use PATCH to update a student.");
      return mcqJson(await updateMcqStudent(body));
    }
    if (params.get("move") === "true") {
      if (!editing) throw new McqExamError(400, "Use PATCH to move an assessment.");
      return mcqJson(await moveMcqExam(body?.id, body?.from, body?.to));
    }
    if (params.get("classDays") === "true") {
      if (!editing || typeof body?.id !== "string" || !body.id) throw new McqExamError(400, "Provide a batch ID.");
      return mcqJson(await saveMcqBatchClassDays(body.id, body.classDays));
    }
    if (params.get("batches") === "true") {
      if (editing && (typeof body?.id !== "string" || !body.id)) throw new McqExamError(400, "Provide a batch ID.");
      return mcqJson(await saveMcqBatch(body, editing ? body.id : undefined), editing ? 200 : 201);
    }
    if (params.get("assignment") === "true") {
      if (!editing || typeof body?.id !== "string" || (body.batchId !== null && typeof body.batchId !== "string"))
        throw new McqExamError(400, "Provide an assessment and batch.");
      if (body.action !== undefined && body.action !== "add" && body.action !== "remove")
        throw new McqExamError(400, "Invalid assignment action.");
      return mcqJson(await assignMcqExam(body.id, body.batchId, body.action));
    }
    if (editing && (typeof body?.id !== "string" || !body.id))
      throw new McqExamError(400, "Provide an examination ID.");
    return mcqJson(await saveMcqExam(body, editing ? body.id : undefined), editing ? 200 : 201);
  } catch (error) {
    return mcqError(error);
  }
}
export const POST = (request: Request) => save(request, false);
export const PATCH = (request: Request) => save(request, true);

export async function DELETE(request: Request) {
  try {
    const denied = await authorizeMcqAdmin(request);
    if (denied) return denied;
    const params = new URL(request.url).searchParams;
    const id = params.get("id")?.trim();
    if (!id || id.length > 128) throw new McqExamError(400, "Provide an examination ID.");
    if (params.has("attemptId")) {
      const attemptId = params.get("attemptId")?.trim();
      if (!attemptId || attemptId.length > 128) throw new McqExamError(400, "Provide an examination result ID.");
      return mcqJson(await deleteMcqExamResult(id, attemptId));
    }
    return mcqJson(await deleteMcqExam(id));
  } catch (error) {
    return mcqError(error);
  }
}
