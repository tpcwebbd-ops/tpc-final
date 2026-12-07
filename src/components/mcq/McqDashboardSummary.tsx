/*
|-----------------------------------------
| setting up the Practice Quiz summary and batch list
|-----------------------------------------
*/

"use client";

import { ChevronDown, Pencil, Plus, RefreshCw, UsersRound } from "lucide-react";
import { useState } from "react";

import { LoadingState } from "@/components/ui/loading-state";
import { mcqDate, UNASSIGNED_MCQ_BATCH, type McqBatchOption } from "@/lib/dashboard/mcq-exams";
import {
  useGetMcqBatchOptionsQuery,
  useGetMcqBatchesQuery,
  useGetMcqSummaryQuery,
} from "@/redux/features/dashboard/mcq-exams/mcqExamsSlice";

import { McqError, McqPagination } from "./mcq-ui";
import McqQuizList from "./McqQuizList";

export default function McqDashboardSummary({
  canCreate,
  canDelete,
  canUpdate,
  onEdit,
  onNewQuiz,
  onEditBatch,
  onResults,
}: {
  canCreate: boolean;
  canDelete: boolean;
  canUpdate: boolean;
  onEdit: (id: string) => void;
  onNewQuiz: (batchId: string) => void;
  onEditBatch: (batch: McqBatchOption) => void;
  onResults: (batchId: string, quizId?: string) => void;
}) {
  const [page, setPage] = useState(1);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [adding, setAdding] = useState<string | null>(null);
  const [unassignedOpen, setUnassignedOpen] = useState<boolean | null>(null);
  const queryOptions = { refetchOnFocus: true, pollingInterval: 30_000, skipPollingIfUnfocused: true };
  const batches = useGetMcqBatchesQuery(page, queryOptions);
  const options = useGetMcqBatchOptionsQuery();
  const summary = useGetMcqSummaryQuery(undefined, queryOptions);
  const data = batches.currentData;
  const stats = summary.currentData;
  const showUnassigned = unassignedOpen ?? data?.total === 0;
  const quizProps = { batches: options.currentData ?? [], canUpdate, canDelete, onEdit, onResults };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-stone-900">Batches</h2>
          <p className="mt-1 text-sm text-stone-600">{data?.total ?? "—"} total batches</p>
        </div>
        <button
          className="secondary-button"
          disabled={batches.isFetching || summary.isFetching}
          onClick={() => {
            void batches.refetch();
            void options.refetch();
            void summary.refetch();
          }}
          type="button"
        >
          <RefreshCw className={`h-4 w-4 ${batches.isFetching || summary.isFetching ? "animate-spin" : ""}`} /> Refresh
        </button>
      </div>
      {batches.error && <McqError error={batches.error} retry={() => void batches.refetch()} />}
      {options.error && <McqError error={options.error} retry={() => void options.refetch()} />}
      {data && !data.items.length && (
        <div className="rounded-sm border border-dashed border-[#d9c9aa] bg-[#fffdfa] p-8 text-center">
          <p className="font-semibold">No batches yet</p>
        </div>
      )}
      <div className="space-y-3">
        {data?.items.map((batch) => (
          <article className="rounded-sm border border-[#eadfca] bg-[#fffdfa] p-4" key={batch.id}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <button
                  aria-expanded={expanded === batch.id}
                  className="flex items-center gap-2 text-left font-semibold text-stone-900"
                  onClick={() => setExpanded(expanded === batch.id ? null : batch.id)}
                  type="button"
                >
                  <ChevronDown
                    className={`h-4 w-4 transition-transform ${expanded === batch.id ? "" : "-rotate-90"}`}
                  />
                  <span className="break-words">{batch.title}</span>
                </button>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-stone-600">
                  <span>
                    <strong className="text-stone-900">{batch.quizCount}</strong> practice quizzes
                  </span>
                  <span>
                    <strong className="text-stone-900">{batch.questionCount}</strong> questions
                  </span>
                  <span>
                    <strong className="text-stone-900">{batch.students}</strong> students completed
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {canCreate && (
                  <button className="secondary-button" onClick={() => onNewQuiz(batch.id)} type="button">
                    <Plus className="h-4 w-4" /> New quiz
                  </button>
                )}
                {canUpdate && (
                  <button
                    className="secondary-button"
                    onClick={() => {
                      setExpanded(batch.id);
                      setAdding(adding === batch.id ? null : batch.id);
                    }}
                    type="button"
                  >
                    {adding === batch.id ? "Close" : "Add existing"}
                  </button>
                )}
                {canUpdate && (
                  <button
                    aria-label={`Edit batch ${batch.title}`}
                    className="secondary-button"
                    onClick={() => onEditBatch(batch)}
                    type="button"
                  >
                    <Pencil className="h-4 w-4" /> Edit batch
                  </button>
                )}
                <button className="secondary-button" onClick={() => onResults(batch.id)} type="button">
                  <UsersRound className="h-4 w-4" /> Results
                </button>
              </div>
            </div>
            {expanded === batch.id && (
              <div className="mt-4 space-y-4 border-t border-[#eadfca] pt-4">
                {adding === batch.id && (
                  <section className="space-y-3">
                    <h4 className="font-semibold">Add existing practice quizzes</h4>
                    <McqQuizList {...quizProps} batchId={UNASSIGNED_MCQ_BATCH} targetBatchId={batch.id} />
                  </section>
                )}
                <McqQuizList {...quizProps} batchId={batch.id} />
              </div>
            )}
          </article>
        ))}
      </div>
      <McqPagination onChange={setPage} page={page} pageSize={25} total={data?.total ?? 0} />
      {!!data?.unassigned && (
        <section className="space-y-3 rounded-sm border border-[#eadfca] bg-[#fffdfa] p-4">
          <button
            aria-expanded={showUnassigned}
            className="flex items-center gap-2 text-left font-semibold"
            onClick={() => setUnassignedOpen(!showUnassigned)}
            type="button"
          >
            <ChevronDown className={`h-4 w-4 transition-transform ${showUnassigned ? "" : "-rotate-90"}`} />
            Unassigned practice quizzes ({data.unassigned})
          </button>
          {showUnassigned && <McqQuizList {...quizProps} batchId={UNASSIGNED_MCQ_BATCH} />}
        </section>
      )}
      {summary.error && <McqError error={summary.error} retry={() => void summary.refetch()} />}
      <div className="grid gap-3 lg:grid-cols-2">
        <section className="rounded-sm border border-[#eadfca] bg-[#fffdfa] p-4">
          <h3 className="font-semibold text-stone-900">Latest result</h3>
          {stats?.latestResult ? (
            <div className="mt-3 text-sm text-stone-600">
              <p className="break-words font-semibold text-stone-900">{stats.latestResult.studentName}</p>
              <p className="mt-1 break-words">{stats.latestResult.examTitle}</p>
              <p className="mt-1">
                {stats.latestResult.score} / {stats.latestResult.totalMarks} marks ·{" "}
                {mcqDate(stats.latestResult.submittedAt)}
              </p>
              <button
                className="mt-3 text-sm font-medium text-amber-800 hover:underline"
                onClick={() => onResults("", stats.latestResult!.examId)}
                type="button"
              >
                View results
              </button>
            </div>
          ) : (
            <p className="mt-3 text-sm text-stone-600">{stats ? "No completed results yet." : "—"}</p>
          )}
        </section>
        <section className="rounded-sm border border-[#eadfca] bg-[#fffdfa] p-4">
          <h3 className="font-semibold text-stone-900">Batch performance</h3>
          <p className="mt-1 text-xs text-stone-600">Average of each student’s latest completed attempt</p>
          {stats?.topBatches.length ? (
            <ul className="mt-2 divide-y divide-[#eadfca]">
              {stats.topBatches.map((batch) => (
                <li className="flex items-center justify-between gap-3 py-2 text-sm" key={batch.id}>
                  <button
                    className="min-w-0 break-words text-left font-medium text-amber-800 hover:underline"
                    onClick={() => onResults(batch.id)}
                    type="button"
                  >
                    {batch.title}
                  </button>
                  <span className="shrink-0 text-stone-600">
                    {batch.average}% · {batch.students} students
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-stone-600">{stats ? "No batch results yet." : "—"}</p>
          )}
        </section>
      </div>
      {((batches.isFetching && !data) ||
        (options.isLoading && !options.currentData) ||
        (summary.isLoading && !stats)) && <LoadingState label="Loading practice quiz" overlay />}
    </div>
  );
}
