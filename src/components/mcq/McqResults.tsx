/*
|-----------------------------------------
| setting up Practice Quiz results and filters
|-----------------------------------------
*/

"use client";

import { RefreshCw, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";

import { useConfirmDelete } from "@/components/confirm-delete-provider";
import { toast } from "@/components/ui/global-toast";
import { LoadingState } from "@/components/ui/loading-state";
import {
  mcqDate,
  mcqDuration,
  UNASSIGNED_MCQ_BATCH,
  type McqAttemptSummary,
  type McqNameSort,
} from "@/lib/dashboard/mcq-exams";
import {
  useDeleteMcqResultMutation,
  useGetMcqBatchOptionsQuery,
  useGetMcqQuizOptionsQuery,
  useGetMcqResultQuery,
  useGetMcqResultsQuery,
} from "@/redux/features/dashboard/mcq-exams/mcqExamsSlice";

import { McqError, McqPagination, mcqApiError } from "./mcq-ui";
import McqNameSortControl from "./McqNameSort";
import McqResultView from "./McqResultView";

type Filters = { batchId: string; id: string; q: string; from: string; to: string };

export default function McqResults({
  canDelete,
  initialBatch,
  initialQuiz = "",
}: {
  canDelete: boolean;
  initialBatch: string;
  initialQuiz?: string;
}) {
  const initial = { batchId: initialBatch, id: initialQuiz, q: "", from: "", to: "" };
  const [filters, setFilters] = useState<Filters>(initial);
  const [applied, setApplied] = useState<Filters>(initial);
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<McqNameSort>("recent");
  const [selected, setSelected] = useState<{ id: string; examId: string } | null>(null);
  const confirmDelete = useConfirmDelete();
  const [remove, removeState] = useDeleteMcqResultMutation();
  const options = useGetMcqBatchOptionsQuery();
  const quizzes = useGetMcqQuizOptionsQuery();
  const results = useGetMcqResultsQuery(
    {
      page,
      sort,
      id: applied.id || undefined,
      batchId: applied.batchId || undefined,
      q: applied.q || undefined,
      from: applied.from || undefined,
      to: applied.to || undefined,
    },
    { refetchOnFocus: true, pollingInterval: 30_000, skipPollingIfUnfocused: true },
  );
  const detail = useGetMcqResultQuery(
    { id: selected?.examId ?? "", attemptId: selected?.id ?? "" },
    { skip: !selected },
  );
  function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setApplied({ ...filters, q: filters.q.trim() });
  }
  async function destroy(item: McqAttemptSummary) {
    if (
      !(await confirmDelete(
        `Delete the result for "${item.studentName}", attempt ${item.attemptNumber} in "${item.examTitle}"? This permanently removes this result, its saved answers, and timings. This cannot be undone.`,
      ))
    )
      return;
    try {
      await remove({ id: item.examId, attemptId: item.id }).unwrap();
      if (results.currentData?.items.length === 1 && page > 1) setPage(page - 1);
      toast.success("Student result deleted.");
    } catch (error) {
      toast.error(mcqApiError(error));
    }
  }

  if (selected) {
    return (
      <section className="space-y-4">
        <button className="secondary-button" onClick={() => setSelected(null)} type="button">
          Back to results
        </button>
        {detail.isFetching && !detail.currentData && <LoadingState label="Loading result" overlay />}
        {detail.error && <McqError error={detail.error} retry={() => void detail.refetch()} />}
        {detail.currentData && <McqResultView detail={detail.currentData} result={detail.currentData} />}
      </section>
    );
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-stone-900">Student results</h2>
        <div className="flex flex-wrap items-center gap-3">
          <McqNameSortControl
            label="results by student name"
            value={sort}
            onChange={(value) => {
              setSort(value);
              setPage(1);
            }}
          />
          <button
            className="secondary-button"
            disabled={results.isFetching}
            onClick={() => void results.refetch()}
            type="button"
          >
            <RefreshCw className={`h-4 w-4 ${results.isFetching ? "animate-spin" : ""}`} /> Refresh
          </button>
        </div>
      </div>
      <form
        className="grid gap-3 rounded-xm border border-[#eadfca] bg-[#fffdfa] p-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_150px_150px_auto]"
        onSubmit={apply}
      >
        <label className="text-sm text-stone-600">
          Batch
          <select
            className="input mt-1"
            onChange={(event) => {
              const next = { ...filters, batchId: event.target.value, id: "" };
              setFilters(next);
              setApplied({ ...next, q: next.q.trim() });
              setPage(1);
            }}
            value={filters.batchId}
          >
            <option value="">All batches</option>
            {options.currentData?.map((batch) => (
              <option key={batch.id} value={batch.id}>
                {batch.title}
              </option>
            ))}
            <option value={UNASSIGNED_MCQ_BATCH}>Unassigned</option>
          </select>
        </label>
        <label className="text-sm text-stone-600">
          Practice quiz
          <select
            className="input mt-1"
            onChange={(event) => {
              const next = { ...filters, id: event.target.value };
              setFilters(next);
              setApplied({ ...next, q: next.q.trim() });
              setPage(1);
            }}
            value={filters.id}
          >
            <option value="">All practice quizzes</option>
            {quizzes.currentData
              ?.filter(
                (quiz) =>
                  !filters.batchId ||
                  (filters.batchId === UNASSIGNED_MCQ_BATCH
                    ? !(quiz.batchIds ?? (quiz.batchId ? [quiz.batchId] : [])).length
                    : (quiz.batchIds ?? (quiz.batchId ? [quiz.batchId] : [])).includes(filters.batchId)),
              )
              .map((quiz) => (
                <option key={quiz.id} value={quiz.id}>
                  {quiz.title}
                </option>
              ))}
          </select>
        </label>
        <label className="text-sm text-stone-600">
          Student or mobile
          <input
            className="input mt-1"
            maxLength={120}
            onChange={(event) => setFilters({ ...filters, q: event.target.value })}
            value={filters.q}
          />
        </label>
        <label className="text-sm text-stone-600">
          From
          <input
            className="input mt-1"
            onChange={(event) => setFilters({ ...filters, from: event.target.value })}
            type="date"
            value={filters.from}
          />
        </label>
        <label className="text-sm text-stone-600">
          To
          <input
            className="input mt-1"
            onChange={(event) => setFilters({ ...filters, to: event.target.value })}
            type="date"
            value={filters.to}
          />
        </label>
        <button className="secondary-button self-end" type="submit">
          Search
        </button>
      </form>
      {options.error && <McqError error={options.error} retry={() => void options.refetch()} />}
      {quizzes.error && <McqError error={quizzes.error} retry={() => void quizzes.refetch()} />}
      {results.error && <McqError error={results.error} retry={() => void results.refetch()} />}
      {((results.isFetching && !results.currentData) ||
        (options.isLoading && !options.currentData) ||
        (quizzes.isLoading && !quizzes.currentData) ||
        removeState.isLoading) && (
        <LoadingState label={removeState.isLoading ? "Deleting result" : "Loading results"} overlay />
      )}
      {results.currentData && (
        <div className="flex flex-wrap gap-4 text-sm text-stone-600">
          <span>
            <strong className="text-stone-900">{results.currentData.participants}</strong> students participated
          </span>
          <span>
            <strong className="text-stone-900">{results.currentData.total}</strong> completed attempts
          </span>
        </div>
      )}
      {!results.isFetching && !results.error && !results.currentData?.items.length && (
        <div className="rounded-xm border border-dashed border-[#d9c9aa] bg-[#fffdfa] p-8 text-center">
          <p className="font-semibold">No completed results found</p>
        </div>
      )}
      {!!results.currentData?.items.length && (
        <div className="overflow-x-auto rounded-xm border border-[#eadfca] bg-white">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Student examination results</caption>
            <thead className="bg-[#fffaf0] text-stone-600">
              <tr>
                {[
                  "Student",
                  "Mobile",
                  "Batch",
                  "Practice quiz",
                  "Attempt",
                  "Marks",
                  "Total time",
                  "Completed (BD)",
                  "Actions",
                ].map((heading) => (
                  <th className="whitespace-nowrap px-3 py-3 font-medium" key={heading} scope="col">
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {results.currentData.items.map((item) => (
                <tr className="border-t border-[#eadfca] hover:bg-amber-50/50" key={item.id}>
                  <td className="max-w-60 break-words px-3 py-3 font-medium">{item.studentName}</td>
                  <td className="px-3 py-3">{item.mobile}</td>
                  <td className="max-w-60 break-words px-3 py-3">{item.batchTitle ?? "Unassigned"}</td>
                  <td className="max-w-60 break-words px-3 py-3">{item.examTitle}</td>
                  <td className="px-3 py-3">{item.attemptNumber}</td>
                  <td className="whitespace-nowrap px-3 py-3">
                    {item.score} / {item.totalMarks}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3">{mcqDuration(item.totalTimeMs)}</td>
                  <td className="whitespace-nowrap px-3 py-3">{mcqDate(item.submittedAt)}</td>
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-2">
                      <button
                        aria-label={`View result for ${item.studentName}, attempt ${item.attemptNumber}`}
                        className="secondary-button"
                        onClick={() => setSelected({ id: item.id, examId: item.examId })}
                        type="button"
                      >
                        View
                      </button>
                      {canDelete && (
                        <button
                          aria-label={`Delete result for ${item.studentName}, attempt ${item.attemptNumber}`}
                          className="secondary-button border-red-200 text-red-700 hover:bg-red-50"
                          disabled={removeState.isLoading}
                          onClick={() => void destroy(item)}
                          type="button"
                        >
                          <Trash2 className="h-4 w-4" />{" "}
                          {removeState.isLoading && removeState.originalArgs?.attemptId === item.id
                            ? "Deleting..."
                            : "Delete"}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <McqPagination onChange={setPage} page={page} pageSize={50} total={results.currentData?.total ?? 0} />
    </section>
  );
}
