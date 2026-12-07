/*
|-----------------------------------------
| setting up MCQ examination management and summary API hooks
|-----------------------------------------
*/

import type {
  McqBankFilters,
  McqBatch,
  McqBatchOption,
  McqBatchesPage,
  McqDashboardSummary,
  McqExam,
  McqExamInput,
  McqExamListFilters,
  McqExamSummary,
  McqQuestionBankPage,
  McqQuizOption,
  McqResult,
  McqResultFilters,
  McqResultsPage,
} from "@/lib/dashboard/mcq-exams";
import { apiSlice } from "@/redux/api/apiSlice";

const mcqApi = apiSlice.enhanceEndpoints({ addTagTypes: ["McqExam"] }).injectEndpoints({
  endpoints: (build) => ({
    getMcqExams: build.query<{ items: McqExamSummary[]; total: number; page: number }, number | McqExamListFilters>({
      query: (value) => ({ url: "practice-quiz/v1", params: typeof value === "number" ? { page: value } : value }),
      providesTags: ["McqExam"],
    }),
    getMcqExam: build.query<McqExam, string>({
      query: (id) => ({ url: "practice-quiz/v1", params: { id } }),
      providesTags: ["McqExam"],
    }),
    getMcqSummary: build.query<McqDashboardSummary, void>({
      query: () => ({ url: "practice-quiz/v1", params: { summary: "true" } }),
      providesTags: ["McqExam"],
    }),
    getMcqBatchOptions: build.query<McqBatchOption[], void>({
      query: () => ({ url: "practice-quiz/v1", params: { options: "true" } }),
      providesTags: ["McqExam"],
    }),
    getMcqBatches: build.query<McqBatchesPage, number>({
      query: (page) => ({ url: "practice-quiz/v1", params: { batches: "true", page } }),
      providesTags: ["McqExam"],
    }),
    getMcqQuizOptions: build.query<McqQuizOption[], void>({
      query: () => ({ url: "practice-quiz/v1", params: { quizOptions: "true" } }),
      providesTags: ["McqExam"],
    }),
    getMcqQuestionBank: build.query<McqQuestionBankPage, McqBankFilters>({
      query: (params) => ({ url: "practice-quiz/v1", params: { ...params, bank: "true" } }),
      providesTags: ["McqExam"],
    }),
    saveMcqExam: build.mutation<McqExam, McqExamInput & { id?: string }>({
      query: (body) => ({ url: "practice-quiz/v1", method: body.id ? "PATCH" : "POST", body }),
      invalidatesTags: ["McqExam"],
    }),
    saveMcqBatch: build.mutation<McqBatch, { id?: string; title: string }>({
      query: (body) => ({
        url: "practice-quiz/v1",
        params: { batches: "true" },
        method: body.id ? "PATCH" : "POST",
        body,
      }),
      invalidatesTags: ["McqExam"],
    }),
    assignMcqExam: build.mutation<McqExam, { id: string; batchId: string | null }>({
      query: (body) => ({ url: "practice-quiz/v1", params: { assignment: "true" }, method: "PATCH", body }),
      invalidatesTags: ["McqExam"],
    }),
    deleteMcqExam: build.mutation<{ ok: boolean; deletedAttempts: number; deletedStudents: number }, string>({
      query: (id) => ({ url: "practice-quiz/v1", method: "DELETE", params: { id } }),
      invalidatesTags: ["McqExam"],
    }),
    deleteMcqResult: build.mutation<{ ok: boolean }, { id: string; attemptId: string }>({
      query: (params) => ({ url: "practice-quiz/v1", method: "DELETE", params }),
      invalidatesTags: ["McqExam"],
    }),
    getMcqResults: build.query<McqResultsPage, McqResultFilters>({
      query: (params) => ({ url: "practice-quiz/v1", params: { ...params, results: "true" } }),
      providesTags: ["McqExam"],
    }),
    getMcqResult: build.query<McqResult, { id: string; attemptId: string }>({
      query: (params) => ({ url: "practice-quiz/v1", params }),
      providesTags: ["McqExam"],
    }),
  }),
});
export const {
  useGetMcqExamsQuery,
  useGetMcqExamQuery,
  useGetMcqSummaryQuery,
  useGetMcqBatchOptionsQuery,
  useGetMcqBatchesQuery,
  useGetMcqQuizOptionsQuery,
  useGetMcqQuestionBankQuery,
  useSaveMcqExamMutation,
  useSaveMcqBatchMutation,
  useAssignMcqExamMutation,
  useDeleteMcqExamMutation,
  useDeleteMcqResultMutation,
  useGetMcqResultsQuery,
  useGetMcqResultQuery,
} = mcqApi;
