/*
|-----------------------------------------
| setting up public MCQ examination links without account sign-in
|-----------------------------------------
*/

import type { Metadata } from "next";

import McqStudentExam from "@/components/mcq/McqStudentExam";

export const metadata: Metadata = {
  title: "Practice Quiz | TestPrep Center",
  robots: { index: false, follow: false },
};
export default async function PublicMcqPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ batch?: string | string[] }> }) {
  const { slug } = await params;
  const { batch } = await searchParams;
  return <McqStudentExam slug={slug} batchCode={typeof batch === "string" ? batch : undefined} />;
}
