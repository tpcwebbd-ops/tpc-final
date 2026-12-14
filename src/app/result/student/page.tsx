/*
|-----------------------------------------
| setting up public student result page
|-----------------------------------------
*/

import type { Metadata } from "next";

import StudentResultSearch from "./student-result-search";

export const metadata: Metadata = {
  title: "Student Results | TestPrep Center",
  robots: { index: false, follow: false },
};

export default function StudentResultPage() {
  return <StudentResultSearch />;
}
