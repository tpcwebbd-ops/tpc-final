/*
|-----------------------------------------
| setting up mcqStudentApi.ts for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
| @copyright: Toufiquer, 11 December, 2026
|-----------------------------------------
*/

import type { McqPublicExam, McqStudentState } from "@/lib/dashboard/mcq-exams";
import { apiSlice } from "@/redux/api/apiSlice";

type ExamKey = { slug: string; batchCode?: string };
type StudentAction = ExamKey & { body: Record<string, unknown> };
const url = ({ slug }: ExamKey) => `../mcq/${encodeURIComponent(slug)}`;

const studentApi = apiSlice.injectEndpoints({
  endpoints: (build) => ({
    getPublicMcq: build.query<McqPublicExam, ExamKey>({
      query: (key) => ({
        url: url(key),
        params: key.batchCode ? { batch: key.batchCode } : undefined,
        cache: "no-store",
      }),
      // The session is private and can change in another tab; don't reuse it after leaving the page.
      keepUnusedDataFor: 0,
    }),
    updatePublicMcq: build.mutation<McqStudentState, StudentAction>({
      query: ({ body, ...key }) => ({
        url: url(key),
        params: key.batchCode ? { batch: key.batchCode } : undefined,
        method: "POST",
        body,
      }),
    }),
  }),
});

export const { useGetPublicMcqQuery, useUpdatePublicMcqMutation } = studentApi;
