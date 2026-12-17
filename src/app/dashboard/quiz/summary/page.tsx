/*
|-----------------------------------------
| setting up the Quiz summary page
|-----------------------------------------
*/

import { Suspense } from "react";

import McqSubpage from "@/components/mcq/McqSubpage";
import { LoadingState } from "@/components/ui/loading-state";

export default function Page() {
  return <Suspense fallback={<LoadingState label="Loading summary" />}><McqSubpage tab="summary" /></Suspense>;
}
