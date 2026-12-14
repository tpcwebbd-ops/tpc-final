/*
|-----------------------------------------
| setting up Practice Quiz section page
|-----------------------------------------
*/

import { Suspense } from "react";

import McqSubpage from "@/components/mcq/McqSubpage";
import { LoadingState } from "@/components/ui/loading-state";

export default function Page() {
  return <Suspense fallback={<LoadingState label="Loading practice quiz" />}><McqSubpage tab="practice" /></Suspense>;
}
