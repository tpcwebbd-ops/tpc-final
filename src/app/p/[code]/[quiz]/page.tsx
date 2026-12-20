/*
|-----------------------------------------
| setting up batch quiz links under /p
|-----------------------------------------
*/

import BatchQuizPage, { batchQuizMetadata } from "@/lib/pages/mcq-batch-page";

export const generateMetadata = batchQuizMetadata("p");
export default BatchQuizPage;
