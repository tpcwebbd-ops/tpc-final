/*
|-----------------------------------------
| setting up public practice quiz student result lookup
|-----------------------------------------
*/

import { rateLimitDistributed } from "@/app/api/lib/api-rate-limit";
import { McqExamError } from "@/lib/dashboard/mcq-exams";
import { getMcqStudentBatches, getMcqStudentReport, mcqExamResult } from "@/lib/services/mcq-exams";

const json = (value: unknown, status = 200) =>
  Response.json(value, { status, headers: { "Cache-Control": "private, no-store" } });

export async function POST(request: Request) {
  const limited = await rateLimitDistributed(request, "public-student-result", 5, 60_000);
  if (limited) return limited;
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body.mobile !== "string" || !/^\d{11}$/.test(body.mobile))
      return json({ error: "Enter exactly 11 digits for the mobile number." }, 400);

    if (body.examId !== undefined || body.attemptId !== undefined) {
      if (typeof body.examId !== "string" || !body.examId || body.examId.length > 128 ||
          typeof body.attemptId !== "string" || !body.attemptId || body.attemptId.length > 128)
        return json({ error: "Invalid result." }, 400);
      const result = await mcqExamResult(body.examId, body.attemptId);
      if (result.mobile !== body.mobile) return json({ error: "Result not found." }, 404);
      return json(result);
    }
    const [report, batches] = await Promise.all([getMcqStudentReport(body.mobile), getMcqStudentBatches(body.mobile)]);
    return json({ ...report, batches });
  } catch (error) {
    if (error instanceof McqExamError) return json({ error: error.message }, error.status);
    console.error("Public student result lookup failed", error);
    return json({ error: "Could not load results. Please try again." }, 500);
  }
}
