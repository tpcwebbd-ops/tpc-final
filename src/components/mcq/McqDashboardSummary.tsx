/*
|-----------------------------------------
| setting up McqDashboardSummary.tsx for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
| @copyright: Toufiquer, 9 December, 2026
|-----------------------------------------
*/

"use client";

import { ChevronDown, LayoutGrid, Pencil, Plus, Trophy, UsersRound } from "lucide-react";
import { useState } from "react";

import { toast } from "@/components/ui/global-toast";
import type { McqBatchOption, McqExamKind, McqQuizOption } from "@/lib/dashboard/mcq-exams";
import {
  useAssignMcqExamMutation,
  useGetMcqBatchesQuery,
  useGetMcqQuizOptionsQuery,
  useGetMcqSummaryQuery,
} from "@/redux/features/dashboard/mcq-exams/mcqExamsSlice";

import { McqError, McqPagination, mcqApiError } from "./mcq-ui";

export default function McqDashboardSummary({
  manage,
  canUpdate,
  canCreate,
  onEditBatch,
  onNewQuiz,
  onResults,
}: {
  manage: boolean;
  canUpdate: boolean;
  canCreate: boolean;
  onEditBatch: (batch: McqBatchOption) => void;
  onNewQuiz: (kind: McqExamKind) => void;
  onResults: (batchId: string, quizId?: string) => void;
}) {
  const [page, setPage] = useState(1);
  const [columns, setColumns] = useState(2);
  const batches = useGetMcqBatchesQuery(page);
  const options = useGetMcqQuizOptionsQuery();
  const summary = useGetMcqSummaryQuery();
  const [assign, assigning] = useAssignMcqExamMutation();
  const stats = summary.currentData;
  async function change(id: string, batchId: string, action: "add" | "remove") {
    try {
      await assign({ id, batchId, action }).unwrap();
      toast.success(action === "add" ? "Assessment added to batch." : "Assessment removed from batch.");
    } catch (error) {
      toast.error(mcqApiError(error));
    }
  }
  const metrics = [
    { title: "Total students", value: stats?.students, caption: "Unique participants" },
    { title: "Practice attendance", value: stats?.practiceStudents, caption: "Students with completed quizzes" },
    { title: "Monthly attendance", value: stats?.monthlyStudents, caption: "Students with completed tests" },
  ];
  const highlights = [
    ["Best practice quiz", stats?.bestPractice],
    ["Lowest practice quiz", stats?.worstPractice],
    ["Best monthly test", stats?.bestMonthly],
    ["Lowest monthly test", stats?.worstMonthly],
  ] as const;
  return (
    <div className="space-y-7">
      {!manage && (
        <section className="rounded-2xl border border-[#eadfca] bg-[#fffdfa] p-5 sm:p-6">
          <div className="mb-5">
            <p className="text-xs font-bold uppercase tracking-[.16em] text-amber-700">Overview</p>
            <h2 className="mt-1 text-xl font-semibold text-stone-900">Student Summary</h2>
            <p className="mt-1 text-sm text-stone-500">A snapshot of participation and assessment performance.</p>
          </div>
          {summary.error && <McqError error={summary.error} retry={() => void summary.refetch()} />}
          <div className="grid gap-3 md:grid-cols-3">
            {metrics.map((metric) => (
              <div key={metric.title} className="rounded-xl border border-[#eee4d3] bg-white p-4">
                <p className="text-sm font-medium text-stone-500">{metric.title}</p>
                <p className="mt-2 text-3xl font-semibold tracking-tight text-stone-900">{metric.value ?? "—"}</p>
                <p className="mt-1 text-xs text-stone-500">{metric.caption}</p>
              </div>
            ))}
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {highlights.map(([label, item]) => (
              <div key={label} className="rounded-xl bg-[#f8f2e8] p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">{label}</p>
                <p className="mt-2 break-words text-sm font-semibold text-stone-800">
                  {item?.title ?? "No results yet"}
                </p>
                <p className="mt-1 text-xs text-amber-800">{item ? `${item.average}% average` : "—"}</p>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-stone-500">
            Performance uses each student’s latest completed attempt per assessment.
          </p>
        </section>
      )}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.16em] text-amber-700">Your groups</p>
            <h2 className="mt-1 text-xl font-semibold text-stone-900">Batch Summary</h2>
            <p className="mt-1 text-sm text-stone-500">
              {batches.currentData?.total ?? "—"} batches · Expand a card to see assessments
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="mr-1 text-xs font-medium text-stone-500">Columns</span>
            {[1, 2, 3, 4].map((n) => (
              <button
                key={n}
                aria-label={`${n} column${n > 1 ? "s" : ""}`}
                aria-pressed={columns === n}
                onClick={() => setColumns(n)}
                type="button"
                className={`flex h-9 min-w-9 items-center justify-center rounded-lg border px-2 text-xs font-semibold transition ${columns === n ? "border-amber-700 bg-amber-800 text-white shadow-sm" : "border-[#e7dbc7] bg-white text-stone-600 hover:border-amber-500"}`}
              >
                <LayoutGrid className="mr-1 h-3.5 w-3.5" />
                {n}
              </button>
            ))}
          </div>
        </div>
        {batches.error && <McqError error={batches.error} retry={() => void batches.refetch()} />}
        {options.error && <McqError error={options.error} retry={() => void options.refetch()} />}
        {batches.isFetching && !batches.currentData && <p className="text-sm text-stone-500">Loading batches…</p>}
        {batches.currentData && !batches.currentData.items.length && (
          <p className="rounded-xl border border-dashed border-[#dfcfb3] p-8 text-center text-sm text-stone-500">
            No batches yet.
          </p>
        )}
        <div
          className={`grid grid-cols-1 gap-4 ${columns >= 2 ? "md:grid-cols-2" : ""} ${columns === 3 ? "xl:grid-cols-3" : columns === 4 ? "xl:grid-cols-4" : ""}`}
        >
          {batches.currentData?.items.map((batch) => (
            <article
              key={batch.id}
              className="min-w-0 rounded-xl border border-[#eadfca] bg-white p-5 shadow-[0_8px_24px_-20px_rgba(120,53,15,.45)]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <span className="text-xs font-semibold uppercase tracking-wider text-amber-700">Batch</span>
                  <h3 className="mt-1 break-words text-lg font-semibold text-stone-900">{batch.title}</h3>
                </div>
                {manage && canUpdate && (
                  <button
                    aria-label={`Edit ${batch.title}`}
                    className="rounded-lg p-2 text-stone-500 hover:bg-amber-50 hover:text-amber-800"
                    onClick={() => onEditBatch(batch)}
                    type="button"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                )}
              </div>
              <div className="my-4 grid grid-cols-2 gap-2">
                <div className="rounded-lg bg-[#faf6ee] p-3">
                  <UsersRound className="mb-2 h-4 w-4 text-amber-700" />
                  <p className="text-lg font-semibold">{batch.students}</p>
                  <p className="text-xs text-stone-500">Participants</p>
                </div>
                <div className="rounded-lg bg-[#faf6ee] p-3">
                  <Trophy className="mb-2 h-4 w-4 text-amber-700" />
                  <p className="truncate text-sm font-semibold" title={batch.topStudent?.name}>
                    {batch.topStudent?.name ?? "—"}
                  </p>
                  <p className="mt-1 text-xs text-stone-500">
                    Top performer{batch.topStudent ? ` · ${Math.round(batch.topStudent.average)}%` : ""}
                  </p>
                </div>
              </div>
              {(["practice", "monthly"] as const).map((kind) => (
                <AssessmentSection
                  key={kind}
                  kind={kind}
                  batchId={batch.id}
                  quizzes={options.currentData ?? []}
                  manage={manage && canUpdate}
                  busy={assigning.isLoading}
                  onChange={change}
                  onResults={onResults}
                />
              ))}
              {manage && (
                <button
                  className="mt-4 text-xs font-semibold text-amber-800 hover:underline"
                  onClick={() => onResults(batch.id)}
                  type="button"
                >
                  View batch results →
                </button>
              )}
            </article>
          ))}
        </div>
        <McqPagination page={page} pageSize={25} total={batches.currentData?.total ?? 0} onChange={setPage} />
        <p className="text-xs text-stone-500">
          Shared assessments appear in every assigned batch. Participation and performance reflect the assessment’s
          results, which are shared across those batches.
        </p>
        {manage && canCreate && (
          <div className="flex flex-wrap gap-2">
            <button className="secondary-button" onClick={() => onNewQuiz("practice")} type="button">
              <Plus className="h-4 w-4" /> Create practice quiz
            </button>
            <button className="secondary-button" onClick={() => onNewQuiz("monthly")} type="button">
              <Plus className="h-4 w-4" /> Create monthly test
            </button>
          </div>
        )}
      </section>
    </div>
  );
}

function AssessmentSection({
  kind,
  batchId,
  quizzes,
  manage,
  busy,
  onChange,
  onResults,
}: {
  kind: McqExamKind;
  batchId: string;
  quizzes: McqQuizOption[];
  manage: boolean;
  busy: boolean;
  onChange: (id: string, batchId: string, action: "add" | "remove") => void;
  onResults: (batchId: string, quizId?: string) => void;
}) {
  const [selected, setSelected] = useState("");
  const relevant = quizzes.filter((q) => (q.kind ?? "practice") === kind);
  const assigned = relevant.filter((q) => (q.batchIds ?? (q.batchId ? [q.batchId] : [])).includes(batchId));
  const available = relevant.filter((q) => !assigned.includes(q));
  return (
    <details className="group border-t border-[#f0e8db] py-3">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-semibold text-stone-700">
        {kind === "practice" ? "Practice quizzes" : "Monthly tests"}
        <span className="flex items-center gap-2 text-xs font-normal text-stone-500">
          {assigned.length}
          <ChevronDown className="h-4 w-4 transition group-open:rotate-180" />
        </span>
      </summary>
      <div className="space-y-2 pt-3">
        {assigned.length ? (
          assigned.map((q) => (
            <div key={q.id} className="flex items-center justify-between gap-2 rounded-lg bg-[#faf7f1] p-2 text-xs">
              <button
                className="min-w-0 break-words text-left font-medium text-amber-900 hover:underline"
                onClick={() => onResults(batchId, q.id)}
                type="button"
              >
                {q.title}
              </button>
              {manage && (
                <button
                  disabled={busy}
                  onClick={() => onChange(q.id, batchId, "remove")}
                  className="shrink-0 text-stone-500 hover:text-red-700"
                  type="button"
                >
                  Remove
                </button>
              )}
            </div>
          ))
        ) : (
          <p className="text-xs text-stone-500">No assessments assigned.</p>
        )}
        {manage && (
          <div className="flex gap-2">
            <select
              aria-label={`Choose ${kind === "practice" ? "practice quiz" : "monthly test"} to add`}
              className="input min-w-0 flex-1 text-xs"
              value={selected}
              onChange={(event) => setSelected(event.target.value)}
            >
              <option value="">Choose an assessment</option>
              {available.map((q) => (
                <option key={q.id} value={q.id}>
                  {q.title}
                </option>
              ))}
            </select>
            <button
              className="secondary-button"
              disabled={!selected || busy}
              onClick={() => {
                onChange(selected, batchId, "add");
                setSelected("");
              }}
              type="button"
            >
              Add
            </button>
          </div>
        )}
      </div>
    </details>
  );
}
