/* setting up the Quiz student settings page */

import { Suspense } from "react";

import McqSubpage from "@/components/mcq/McqSubpage";
import { LoadingState } from "@/components/ui/loading-state";

export default function Page() {
  return (
    <Suspense fallback={<LoadingState label="Loading student settings" />}>
      <McqSubpage tab="settings" />
    </Suspense>
  );
}
