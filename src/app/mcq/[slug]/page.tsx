/*
|-----------------------------------------
| setting up public MCQ examination links without account sign-in
|-----------------------------------------
*/

import McqStudentExam from "@/components/mcq/McqStudentExam";
import { mcqMetadata } from "@/lib/pages/mcq-metadata";
import { mcqShareDetails } from "@/lib/services/mcq-exams";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ batch?: string | string[] }>;
};

export async function generateMetadata({ params, searchParams }: Props) {
  const { slug } = await params;
  const { batch } = await searchParams;
  if (
    !/^[a-f0-9]{32}$/.test(slug) ||
    (batch !== undefined && (typeof batch !== "string" || !/^[0-9A-Z]{3}$/.test(batch) || batch === "000"))
  ) {
    return mcqMetadata("", null);
  }
  const details = await mcqShareDetails({ slug }, batch);
  return mcqMetadata(`/mcq/${slug}${batch ? `?batch=${batch}` : ""}`, details, batch);
}

export default async function PublicMcqPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { batch } = await searchParams;
  return <McqStudentExam slug={slug} batchCode={typeof batch === "string" ? batch : undefined} />;
}
