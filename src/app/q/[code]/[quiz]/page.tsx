/*
|-----------------------------------------
| setting up batch quiz links under /q
|-----------------------------------------
*/

import BatchQuizPage, { batchQuizMetadata } from "@/lib/pages/mcq-batch-page";

export const generateMetadata = batchQuizMetadata("q");
export default BatchQuizPage;
