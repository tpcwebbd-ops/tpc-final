/*
|-----------------------------------------
| setting up public student result page
|-----------------------------------------
*/

import type { Metadata } from "next";

import { socialMetadata } from "@/lib/pages/social-metadata";

import StudentResultSearch from "./student-result-search";

export const metadata: Metadata = {
  ...socialMetadata({
    title: "Student Results | TestPrep Center",
    description: "Look up your quiz and test results with Test Preparation Center.",
    path: "/result/student",
    card: "results",
  }),
  robots: { index: false, follow: false },
};

export default function StudentResultPage() {
  return <StudentResultSearch />;
}
