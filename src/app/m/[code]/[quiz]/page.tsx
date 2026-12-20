/*
|-----------------------------------------
| setting up batch quiz links under /m
|-----------------------------------------
*/

import BatchQuizPage, { batchQuizMetadata } from "@/lib/pages/mcq-batch-page";

export const generateMetadata = batchQuizMetadata("m");
export default BatchQuizPage;
