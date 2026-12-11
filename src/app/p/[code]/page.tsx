/*
|-----------------------------------------
| setting up batch-aware public quiz links
|-----------------------------------------
*/

import { notFound } from "next/navigation";

import McqStudentExam from "@/components/mcq/McqStudentExam";
import { mcqSlugFromSixCharacterCode } from "@/lib/services/mcq-exams";

export const metadata = { robots: { index: false, follow: false } };

export default async function StandaloneQuizPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const match = /^(?:PQ|MT)([1-9][0-9]{0,4})$/.exec(code);
  if (!match) notFound();
  const value = Number(match[1]);
  if (value >= 36 ** 3) notFound();
  const slug = await mcqSlugFromSixCharacterCode(`000${value.toString(36).toUpperCase().padStart(3, "0")}`);
  if (!slug) notFound();
  return <McqStudentExam slug={slug} />;
}
