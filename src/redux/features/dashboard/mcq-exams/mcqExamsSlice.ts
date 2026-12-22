/*
|-----------------------------------------
| setting up mcqExamsSlice.ts for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
| @copyright: Toufiquer, 11 December, 2026
|-----------------------------------------
*/

import type {
  McqBankFilters,
  McqBatch,
  McqBatchOption,
  McqBatchStudents,
  McqBatchesPage,
  McqChoiceFilters,
  McqChoicePage,
  McqDashboardSummary,
  McqExam,
  McqExamInput,
  McqExamKind,
  McqExamListFilters,
  McqExamSummary,
  McqNameSort,
  McqQuestionBankPage,
  McqQuizOption,
  McqResult,
  McqResultFilters,
  McqResultsPage,
  McqStudentContact,
  McqStudentUpdate,
  McqStudentsPage,
  McqStudentReport,
} from "@/lib/dashboard/mcq-exams";
import { mcqTotalMarks, UNASSIGNED_MCQ_BATCH } from "@/lib/dashboard/mcq-exams";
import { apiSlice } from "@/redux/api/apiSlice";
import type { AppDispatch, RootState } from "@/redux/app/store";

const tag = (id: string) => ({ type: "McqExam" as const, id });
const quizTags = ["LIST", "OPTIONS", "BATCHES", "SUMMARY", "BANK"].map(tag);
const resultTags = ["RESULTS", "STUDENTS", "SUMMARY", "BATCHES", "LIST"].map(tag);
type Context = { dispatch: AppDispatch; getState: () => unknown };

type Undo = { undo: () => void };
function patchExam(id: string, apply: (item: McqExam) => void, { dispatch }: Context): Undo[] {
  return [dispatch(mcqApi.util.updateQueryData("getMcqExam", id, apply))];
}
function patchLists(id: string, apply: (item: McqExamSummary) => void, { dispatch, getState }: Context): Undo[] {
  return mcqApi.util.selectCachedArgsForQuery(getState() as RootState, "getMcqExams").map((arg) =>
    dispatch(
      mcqApi.util.updateQueryData("getMcqExams", arg, (draft) => {
        const item = draft.items.find((row) => row.id === id);
        if (item) apply(item);
      }),
    ),
  );
}
function patchOptions(id: string, apply: (item: McqQuizOption) => void, { dispatch }: Context): Undo[] {
  return [
    dispatch(
      mcqApi.util.updateQueryData("getMcqQuizOptions", undefined, (draft) => {
        const item = draft.find((row) => row.id === id);
        if (item) apply(item);
      }),
    ),
  ];
}
function rollback(patches: Undo[], dispatch: AppDispatch, tags: ReturnType<typeof tag>[]) {
  for (const patch of patches.reverse()) patch.undo();
  // Concurrent mutations may overlap. Reconcile after rollback rather than keeping stale data.
  dispatch(mcqApi.util.invalidateTags(tags));
}

const mcqApi = apiSlice.enhanceEndpoints({ addTagTypes: ["McqExam"] }).injectEndpoints({
  endpoints: (build) => ({
    getMcqExams: build.query<{ items: McqExamSummary[]; total: number; page: number }, number | McqExamListFilters>({
      query: (value) => ({ url: "practice-quiz/v1", params: typeof value === "number" ? { page: value } : value }),
      providesTags: [tag("LIST")],
      keepUnusedDataFor: 600,
    }),
    getMcqExam: build.query<McqExam, string>({
      query: (id) => ({ url: "practice-quiz/v1", params: { id } }),
      providesTags: (_r, _e, id) => [tag(`EXAM:${id}`)],
      keepUnusedDataFor: 600,
    }),
    getMcqSummary: build.query<McqDashboardSummary, void>({
      query: () => ({ url: "practice-quiz/v1", params: { summary: "true" } }),
      providesTags: [tag("SUMMARY")],
      keepUnusedDataFor: 600,
    }),
    getMcqBatchOptions: build.query<McqBatchOption[], void>({
      query: () => ({ url: "practice-quiz/v1", params: { options: "true" } }),
      providesTags: [tag("BATCH_OPTIONS")],
      keepUnusedDataFor: 600,
    }),
    getMcqBatches: build.query<McqBatchesPage, number | { page: number; sort?: McqNameSort }>({
      query: (value) => ({
        url: "practice-quiz/v1",
        params: { batches: "true", ...(typeof value === "number" ? { page: value } : value) },
      }),
      providesTags: [tag("BATCHES")],
      keepUnusedDataFor: 600,
    }),
    getMcqAssessmentChoices: build.query<McqChoicePage, McqChoiceFilters>({
      query: (params) => ({ url: "practice-quiz/v1", params: { ...params, choices: "true" } }),
      providesTags: [tag("OPTIONS")],
    }),
    getMcqQuizOptions: build.query<McqQuizOption[], void>({
      query: () => ({ url: "practice-quiz/v1", params: { quizOptions: "true" } }),
      providesTags: [tag("OPTIONS")],
      keepUnusedDataFor: 600,
    }),
    getMcqQuestionBank: build.query<McqQuestionBankPage, McqBankFilters>({
      query: (params) => ({ url: "practice-quiz/v1", params: { ...params, bank: "true" } }),
      providesTags: [tag("BANK")],
      keepUnusedDataFor: 600,
    }),
    saveMcqExam: build.mutation<McqExam, McqExamInput & { id?: string }>({
      query: (body) => ({ url: "practice-quiz/v1", method: body.id ? "PATCH" : "POST", body }),
      async onQueryStarted(body, context) {
        const { dispatch, getState, queryFulfilled, requestId } = context;
        const patches: Undo[] = [];
        const temporaryId = `pending:${requestId}`;
        if (body.id) {
          const { id, ...input } = body;
          patches.push(
            ...patchExam(
              id,
              (item) => {
                Object.assign(item, input);
              },
              context,
            ),
          );
          patches.push(
            ...patchLists(
              id,
              (item) => {
                item.title = input.title;
                item.status = input.status;
                item.maxAttempts = input.maxAttempts;
                item.questionCount = input.questions.length;
                item.totalMarks = mcqTotalMarks(input.questions);
              },
              context,
            ),
          );
          patches.push(
            ...patchOptions(
              id,
              (item) => {
                item.title = input.title;
                item.status = input.status;
              },
              context,
            ),
          );
        } else {
          for (const arg of mcqApi.util.selectCachedArgsForQuery(getState() as RootState, "getMcqExams")) {
            const filters = typeof arg === "number" ? { page: arg } : arg;
            if (
              filters.page !== 1 ||
              ("sort" in filters && filters.sort && filters.sort !== "recent") ||
              ("kind" in filters && filters.kind && filters.kind !== (body.kind ?? "practice")) ||
              ("batchId" in filters && filters.batchId && filters.batchId !== (body.batchId ?? UNASSIGNED_MCQ_BATCH))
            )
              continue;
            patches.push(
              dispatch(
                mcqApi.util.updateQueryData("getMcqExams", arg, (draft) => {
                  const now = new Date().toISOString();
                  draft.items.unshift({
                    ...body,
                    id: temporaryId,
                    slug: "",
                    batchId: body.batchId ?? null,
                    batchIds: body.batchId ? [body.batchId] : [],
                    createdAt: now,
                    updatedAt: now,
                    questionCount: body.questions.length,
                    totalMarks: mcqTotalMarks(body.questions),
                    participants: 0,
                    completedAttempts: 0,
                    pending: true,
                  });
                  if (draft.items.length > 25) draft.items.pop();
                  draft.total++;
                }),
              ),
            );
          }
          patches.push(
            dispatch(
              mcqApi.util.updateQueryData("getMcqSummary", undefined, (draft) => {
                draft.questions += body.questions.length;
              }),
            ),
          );
        }
        const tags = [...quizTags, ...(body.id ? [tag(`EXAM:${body.id}`)] : [])];
        try {
          const { data } = await queryFulfilled;
          if (!body.id)
            for (const arg of mcqApi.util.selectCachedArgsForQuery(getState() as RootState, "getMcqExams"))
              dispatch(
                mcqApi.util.updateQueryData("getMcqExams", arg, (draft) => {
                  const index = draft.items.findIndex((item) => item.id === temporaryId);
                  if (index >= 0) {
                    const { questions, ...exam } = data;
                    draft.items[index] = {
                      ...exam,
                      questionCount: questions.length,
                      totalMarks: mcqTotalMarks(questions),
                      participants: 0,
                      completedAttempts: 0,
                    };
                  }
                }),
              );
          dispatch(mcqApi.util.invalidateTags(tags));
        } catch {
          rollback(patches, dispatch, tags);
        }
      },
    }),
    saveMcqBatch: build.mutation<McqBatch, { id?: string; title: string; imageUrl?: string | null; startDate?: string | null; endDate?: string | null; startTime?: string | null; endTime?: string | null; timeFormat?: "12" | "24"; studentFee?: number | null; courseTitle?: string | null; courseDescription?: string | null; courseDuration?: string | null; displayBatchSize?: string | null }>({
      query: (body) => ({
        url: "practice-quiz/v1",
        params: { batches: "true" },
        method: body.id ? "PATCH" : "POST",
        body,
      }),
      async onQueryStarted(body, { dispatch, getState, queryFulfilled, requestId }) {
        const patches: Undo[] = [];
        const temporaryId = `pending:${requestId}`;
        if (body.id) {
          patches.push(
            dispatch(
              mcqApi.util.updateQueryData("getMcqBatchOptions", undefined, (draft) => {
                const batch = draft.find((x) => x.id === body.id);
                if (batch) batch.title = body.title;
              }),
            ),
          );
          for (const arg of mcqApi.util.selectCachedArgsForQuery(getState() as RootState, "getMcqBatches"))
            patches.push(
              dispatch(
                mcqApi.util.updateQueryData("getMcqBatches", arg, (draft) => {
                  const batch = draft.items.find((x) => x.id === body.id);
                  if (batch) batch.title = body.title;
                }),
              ),
            );
        } else {
          for (const arg of mcqApi.util.selectCachedArgsForQuery(getState() as RootState, "getMcqBatches")) {
            const filters = typeof arg === "number" ? { page: arg } : arg;
            if (filters.page !== 1 || ("sort" in filters && filters.sort && filters.sort !== "recent")) continue;
            patches.push(
              dispatch(
                mcqApi.util.updateQueryData("getMcqBatches", arg, (draft) => {
                  const now = new Date().toISOString();
                  draft.items.unshift({
                    id: temporaryId,
                    title: body.title,
                    createdAt: now,
                    updatedAt: now,
                    quizCount: 0,
                    questionCount: 0,
                    students: 0,
                    completedAttempts: 0,
                    pending: true,
                  });
                  if (draft.items.length > 25) draft.items.pop();
                  draft.total++;
                }),
              ),
            );
          }
          patches.push(
            dispatch(
              mcqApi.util.updateQueryData("getMcqSummary", undefined, (draft) => {
                draft.batches++;
              }),
            ),
          );
        }
        const tags = [tag("BATCH_OPTIONS"), tag("BATCHES"), tag("SUMMARY"), tag("RESULTS"), tag("STUDENTS")];
        try {
          const { data } = await queryFulfilled;
          if (!body.id)
            for (const arg of mcqApi.util.selectCachedArgsForQuery(getState() as RootState, "getMcqBatches"))
              dispatch(
                mcqApi.util.updateQueryData("getMcqBatches", arg, (draft) => {
                  const item = draft.items.find((batch) => batch.id === temporaryId);
                  if (item) Object.assign(item, data, { pending: false });
                }),
              );
          if (body.id)
            for (const arg of mcqApi.util.selectCachedArgsForQuery(getState() as RootState, "getMcqBatches"))
              dispatch(mcqApi.util.updateQueryData("getMcqBatches", arg, (draft) => {
                const item = draft.items.find((batch) => batch.id === body.id);
                if (item) Object.assign(item, data);
              }));
          dispatch(mcqApi.util.invalidateTags(tags));
        } catch {
          rollback(patches, dispatch, tags);
        }
      },
    }),
    saveMcqBatchClassDays: build.mutation<McqBatch, { id: string; classDays: number[] }>({
      query: (body) => ({ url: "practice-quiz/v1", params: { classDays: "true" }, method: "PATCH", body }),
      async onQueryStarted(body, { dispatch, getState, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          for (const arg of mcqApi.util.selectCachedArgsForQuery(getState() as RootState, "getMcqBatches"))
            dispatch(mcqApi.util.updateQueryData("getMcqBatches", arg, (draft) => {
              const batch = draft.items.find((item) => item.id === body.id);
              if (batch) batch.classDays = data.classDays;
            }));
          dispatch(mcqApi.util.invalidateTags([tag("BATCHES")]));
        } catch {
          // The caller displays the error; the existing schedule remains unchanged.
        }
      },
    }),
    moveMcqExam: build.mutation<
      { id: string; kind: McqExamKind; linksPending?: boolean },
      { id: string; from: McqExamKind; to: McqExamKind }
    >({
      query: (body) => ({ url: "practice-quiz/v1", params: { move: "true" }, method: "PATCH", body }),
      invalidatesTags: (_result, _error, { id }) => [...quizTags, tag(`EXAM:${id}`), tag("STUDENTS"), tag("RESULTS")],
    }),
    assignMcqExam: build.mutation<McqExam, { id: string; batchId: string | null; action?: "add" | "remove" }>({
      query: (body) => ({ url: "practice-quiz/v1", params: { assignment: "true" }, method: "PATCH", body }),
      async onQueryStarted(body, context) {
        const { dispatch, queryFulfilled } = context;
        const update = (item: { batchId: string | null; batchIds?: string[] }) => {
          const existing = item.batchIds ?? (item.batchId ? [item.batchId] : []);
          const ids =
            body.action === "add" && body.batchId
              ? [...new Set([...existing, body.batchId])]
              : body.action === "remove"
                ? existing.filter((id) => id !== body.batchId)
                : body.batchId
                  ? [body.batchId]
                  : [];
          item.batchIds = ids;
          item.batchId = ids[0] ?? null;
        };
        const patches = [
          ...patchExam(body.id, update, context),
          ...patchLists(body.id, update, context),
          ...patchOptions(body.id, update, context),
        ];
        const tags = [tag("LIST"), tag("BATCHES"), tag("OPTIONS"), tag(`EXAM:${body.id}`)];
        try {
          await queryFulfilled;
          dispatch(mcqApi.util.invalidateTags(tags));
        } catch {
          rollback(patches, dispatch, tags);
        }
      },
    }),
    deleteMcqExam: build.mutation<{ ok: boolean; deletedAttempts: number; deletedStudents: number }, string>({
      query: (id) => ({ url: "practice-quiz/v1", method: "DELETE", params: { id } }),
      async onQueryStarted(id, { dispatch, getState, queryFulfilled }) {
        const patches: Undo[] = [];
        for (const arg of mcqApi.util.selectCachedArgsForQuery(getState() as RootState, "getMcqExams"))
          patches.push(
            dispatch(
              mcqApi.util.updateQueryData("getMcqExams", arg, (draft) => {
                const index = draft.items.findIndex((row) => row.id === id);
                if (index >= 0) {
                  draft.items.splice(index, 1);
                  draft.total--;
                }
              }),
            ),
          );
        patches.push(
          dispatch(
            mcqApi.util.updateQueryData("getMcqQuizOptions", undefined, (draft) => {
              const index = draft.findIndex((row) => row.id === id);
              if (index >= 0) draft.splice(index, 1);
            }),
          ),
        );
        const tags = [...quizTags, ...resultTags, tag("RESULT_DETAILS"), tag(`EXAM:${id}`)];
        try {
          await queryFulfilled;
          dispatch(mcqApi.util.invalidateTags(tags));
        } catch {
          rollback(patches, dispatch, tags);
        }
      },
    }),
    deleteMcqResult: build.mutation<{ ok: boolean }, { id: string; attemptId: string }>({
      query: (params) => ({ url: "practice-quiz/v1", method: "DELETE", params }),
      async onQueryStarted(body, { dispatch, getState, queryFulfilled }) {
        const patches: Undo[] = [];
        for (const arg of mcqApi.util.selectCachedArgsForQuery(getState() as RootState, "getMcqResults"))
          patches.push(
            dispatch(
              mcqApi.util.updateQueryData("getMcqResults", arg, (draft) => {
                const index = draft.items.findIndex((row) => row.id === body.attemptId);
                if (index >= 0) {
                  draft.items.splice(index, 1);
                  draft.total--;
                }
              }),
            ),
          );
        const tags = [...resultTags, tag(`RESULT:${body.attemptId}`)];
        try {
          await queryFulfilled;
          dispatch(mcqApi.util.invalidateTags(tags));
        } catch {
          rollback(patches, dispatch, tags);
        }
      },
    }),
    getMcqBatchStudents: build.query<McqBatchStudents, string>({
      query: (batchId) => ({ url: "practice-quiz/v1", params: { batchStudents: "true", batchId } }),
      providesTags: [tag("STUDENTS"), tag("BATCHES")],
    }),
    getMcqStudentContacts: build.query<
      { items: McqStudentContact[]; total: number; page: number },
      { page: number; q?: string }
    >({
      query: (params) => ({ url: "practice-quiz/v1", params: { ...params, contacts: "true" } }),
      providesTags: [tag("STUDENTS")],
    }),
    updateMcqStudent: build.mutation<McqStudentContact, McqStudentUpdate>({
      query: (body) => ({ url: "practice-quiz/v1", params: { contacts: "true" }, method: "PATCH", body }),
      invalidatesTags: [...resultTags, tag("RESULT_DETAILS")],
    }),
    getMcqStudents: build.query<McqStudentsPage, { page: number; q?: string; sort?: McqNameSort }>({
      query: (params) => ({ url: "practice-quiz/v1", params: { ...params, students: "true" } }),
      providesTags: [tag("STUDENTS"), tag("BATCHES")],
      keepUnusedDataFor: 600,
    }),
    getMcqStudentReport: build.query<McqStudentReport, string>({
      query: (mobile) => ({ url: "practice-quiz/v1", params: { students: "true", mobile } }),
      providesTags: [tag("STUDENTS")],
      keepUnusedDataFor: 600,
    }),
    getMcqResults: build.query<McqResultsPage, McqResultFilters>({
      query: (params) => ({ url: "practice-quiz/v1", params: { ...params, results: "true" } }),
      providesTags: [tag("RESULTS")],
      keepUnusedDataFor: 600,
    }),
    getMcqResult: build.query<McqResult, { id: string; attemptId: string }>({
      query: (params) => ({ url: "practice-quiz/v1", params }),
      providesTags: (_r, _e, params) => [tag("RESULT_DETAILS"), tag(`RESULT:${params.attemptId}`)],
      keepUnusedDataFor: 600,
    }),
  }),
});
export const {
  useGetMcqExamsQuery,
  useGetMcqExamQuery,
  useLazyGetMcqExamQuery,
  useLazyGetMcqQuizOptionsQuery,
  useLazyGetMcqResultsQuery,
  useLazyGetMcqResultQuery,
  useGetMcqSummaryQuery,
  useGetMcqBatchOptionsQuery,
  useGetMcqBatchesQuery,
  useGetMcqAssessmentChoicesQuery,
  useGetMcqQuizOptionsQuery,
  useGetMcqQuestionBankQuery,
  useSaveMcqExamMutation,
  useSaveMcqBatchMutation,
  useSaveMcqBatchClassDaysMutation,
  useMoveMcqExamMutation,
  useAssignMcqExamMutation,
  useDeleteMcqExamMutation,
  useDeleteMcqResultMutation,
  useGetMcqStudentsQuery,
  useGetMcqBatchStudentsQuery,
  useGetMcqStudentContactsQuery,
  useUpdateMcqStudentMutation,
  useGetMcqStudentReportQuery,
  useGetMcqResultsQuery,
  useGetMcqResultQuery,
} = mcqApi;
