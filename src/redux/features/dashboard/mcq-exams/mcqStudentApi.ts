/*
|-----------------------------------------
| setting up mcqStudentApi.ts for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
| @copyright: Toufiquer, 11 December, 2026
|-----------------------------------------
*/

import type { McqPublicExam, McqRegistrationResult, McqStudentState } from "@/lib/dashboard/mcq-exams";
import { apiSlice } from "@/redux/api/apiSlice";

type ExamKey = { slug: string; batchCode?: string };
type StudentAction = ExamKey & { body: Record<string, unknown> };
const url = ({ slug }: ExamKey) => `../mcq/${encodeURIComponent(slug)}`;
const post = ({ body, ...key }: StudentAction) => ({
  url: url(key),
  params: key.batchCode ? { batch: key.batchCode } : undefined,
  method: "POST",
  body,
});

const studentApi = apiSlice.injectEndpoints({
  endpoints: (build) => ({
    getPublicMcq: build.query<McqPublicExam, ExamKey>({
      query: (key) => ({
        url: url(key),
        params: key.batchCode ? { batch: key.batchCode } : undefined,
        cache: "no-store",
        responseHandler: async (response: Response) => {
          const length = Number(response.headers.get("Content-Length"));
          if (!response.body || !length) return response.json();
          const reader = response.body.getReader();
          const chunks: Uint8Array[] = [];
          let received = 0;
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            chunks.push(value);
            received += value.length;
            window.dispatchEvent(
              new CustomEvent("mcq-download-progress", {
                detail: Math.min(100, Math.round((received / length) * 100)),
              }),
            );
          }
          const bytes = new Uint8Array(received);
          let offset = 0;
          for (const chunk of chunks) {
            bytes.set(chunk, offset);
            offset += chunk.length;
          }
          return JSON.parse(new TextDecoder().decode(bytes));
        },
      }),
      // The session is private and can change in another tab; don't reuse it after leaving the page.
      keepUnusedDataFor: 0,
    }),
    startPublicMcq: build.mutation<McqRegistrationResult, StudentAction>({ query: post }),
    updatePublicMcq: build.mutation<McqStudentState, StudentAction>({ query: post }),
  }),
});

export const { useGetPublicMcqQuery, useStartPublicMcqMutation, useUpdatePublicMcqMutation } = studentApi;
