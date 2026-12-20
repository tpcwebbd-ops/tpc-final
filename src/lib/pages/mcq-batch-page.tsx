/*
|-----------------------------------------
| setting up batch-aware public quiz links
|-----------------------------------------
*/

import { notFound } from "next/navigation";
import { cache } from "react";

import McqStudentExam from "@/components/mcq/McqStudentExam";
import { parseMcqCode } from "@/lib/dashboard/mcq-short-link";
import { mcqMetadata } from "@/lib/pages/mcq-metadata";
import { mcqBatchLinkDetails } from "@/lib/services/mcq-exams";

type Props = { params: Promise<{ code: string; quiz: string }> };

const resolveQuiz = cache(async (code: string, quiz: string) => {
  const batch = /^B([1-9][0-9]{0,4})$/.exec(code);
  const assessment = parseMcqCode(quiz);
  if (!batch || !assessment) notFound();
  const batchValue = Number(batch[1]);
  if (batchValue >= 36 ** 3) notFound();
  const batchCode = batchValue.toString(36).toUpperCase().padStart(3, "0");
  const details = await mcqBatchLinkDetails(batchCode, assessment.kind, assessment.number);
  if (!details) notFound();
  return { details, batchCode };
});

export function batchQuizMetadata(prefix: "q" | "p" | "m") {
  return async function generateMetadata({ params }: Props) {
    const { code, quiz } = await params;
    const { details, batchCode } = await resolveQuiz(code, quiz);
    return mcqMetadata(`/${prefix}/${code}/${quiz}`, details, batchCode);
  };
}

export default async function BatchQuizPage({ params }: Props) {
  const { code, quiz } = await params;
  const { details, batchCode } = await resolveQuiz(code, quiz);
  return <McqStudentExam slug={details.slug} batchCode={batchCode} />;
}
