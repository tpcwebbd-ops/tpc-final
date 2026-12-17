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
import { mcqShareDetails } from "@/lib/services/mcq-exams";

type Props = { params: Promise<{ code: string }> };

const resolveQuiz = cache(async (code: string) => {
  const match = parseMcqCode(code);
  if (!match) notFound();
  const details = await mcqShareDetails({ shortCode: match.number.toString(36).toUpperCase().padStart(3, "0") });
  if (!details || details.kind !== match.kind) notFound();
  return details;
});

export async function generateMetadata({ params }: Props) {
  const { code } = await params;
  return mcqMetadata(`/p/${code}`, await resolveQuiz(code));
}

export default async function StandaloneQuizPage({ params }: Props) {
  const { code } = await params;
  const { slug } = await resolveQuiz(code);
  return <McqStudentExam slug={slug} />;
}
