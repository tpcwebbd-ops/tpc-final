/*
|-----------------------------------------
| setting up batch-aware public quiz links
|-----------------------------------------
*/

import { notFound } from "next/navigation";

import McqStudentExam from "@/components/mcq/McqStudentExam";
import { mcqSlugFromSixCharacterCode } from "@/lib/services/mcq-exams";

export const metadata = { robots: { index: false, follow: false } };

export default async function BatchQuizPage({ params }: { params: Promise<{ code: string; quiz: string }> }) {
  const { code, quiz } = await params;
  const batch = /^B([1-9][0-9]{0,4})$/.exec(code);
  const assessment = /^(?:PQ|MT)([1-9][0-9]{0,4})$/.exec(quiz);
  if (!batch || !assessment) notFound();
  const batchValue = Number(batch[1]);
  const quizValue = Number(assessment[1]);
  if (batchValue >= 36 ** 3 || quizValue >= 36 ** 3) notFound();
  const batchCode = batchValue.toString(36).toUpperCase().padStart(3, "0");
  const slug = await mcqSlugFromSixCharacterCode(`${batchCode}${quizValue.toString(36).toUpperCase().padStart(3, "0")}`);
  if (!slug) notFound();
  return <McqStudentExam slug={slug} batchCode={batchCode} />;
}
