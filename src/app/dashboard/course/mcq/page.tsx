/*
|-----------------------------------------
| setting up the old MCQ dashboard redirect
|-----------------------------------------
*/

import { redirect } from "next/navigation";

export default function LegacyMcqPage() {
  redirect("/dashboard/practice-quiz");
}
