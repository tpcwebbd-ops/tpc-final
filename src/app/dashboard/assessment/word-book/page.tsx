/* setting up the Quiz dashboard's Word Book library */
import { Suspense } from "react";

import McqSubpage from "@/components/mcq/McqSubpage";
import { LoadingState } from "@/components/ui/loading-state";

export default function Page() {
  return (
    <Suspense fallback={<LoadingState label="Loading Word Book" />}>
      <McqSubpage tab="workbook" />
    </Suspense>
  );
}
