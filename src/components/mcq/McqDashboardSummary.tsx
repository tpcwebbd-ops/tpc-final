/*
|-----------------------------------------
| setting up McqDashboardSummary.tsx for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
| @copyright: Toufiquer, 9 December, 2026
|-----------------------------------------
*/

"use client";

import { ChevronDown, Copy, ExternalLink, Pencil, Plus, Trophy, UsersRound } from "lucide-react";
import { useState } from "react";

import { toast } from "@/components/ui/global-toast";
import type { McqBatchOption, McqExamKind, McqNameSort, McqQuizOption } from "@/lib/dashboard/mcq-exams";
import { mcqSharePath } from "@/lib/dashboard/mcq-short-link";
import {
  useAssignMcqExamMutation,
  useGetMcqBatchesQuery,
  useGetMcqQuizOptionsQuery,
  useGetMcqSummaryQuery,
} from "@/redux/features/dashboard/mcq-exams/mcqExamsSlice";

import { McqError, McqPagination, mcqApiError } from "./mcq-ui";
import { McqBatchDownload } from "./McqDownload";
import McqNameSortControl from "./McqNameSort";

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
  const [sort, setSort] = useState<McqNameSort>("recent");
  const batches = useGetMcqBatchesQuery({ page, sort });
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
        <section className="rounded-xm border border-[#eadfca] bg-[#fffdfa] p-5 sm:p-6">
          <div className="mb-5">
            <p className="text-xs font-bold uppercase tracking-[.16em] text-amber-700">Overview</p>
            <h2 className="mt-1 text-xl font-semibold text-stone-900">Student Summary</h2>
            <p className="mt-1 text-sm text-stone-500">A snapshot of participation and assessment performance.</p>
          </div>
          {summary.error && <McqError error={summary.error} retry={() => void summary.refetch()} />}
          <div className="grid gap-3 md:grid-cols-3">
            {metrics.map((metric) => (
              <div key={metric.title} className="rounded-xm border border-[#eee4d3] bg-white p-4">
                <p className="text-sm font-medium text-stone-500">{metric.title}</p>
                <p className="mt-2 text-3xl font-semibold tracking-tight text-stone-900">{metric.value ?? "—"}</p>
                <p className="mt-1 text-xs text-stone-500">{metric.caption}</p>
              </div>
            ))}
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {highlights.map(([label, item]) => (
              <div key={label} className="rounded-xm bg-[#f8f2e8] p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">{label}</p>
                <p className="mt-2 break-words text-sm font-semibold text-stone-800">
                  {item?.title ?? "No results yet"}
                </p>
                <p className="mt-1 text-xs text-amber-800">{item ? `${item.average}% average` : "—"}</p>
              </div>
            ))}
          </div>
          <div className="mt-5 grid gap-4 lg:grid-cols-2">
            <div className="rounded-xm border border-[#eee4d3] bg-white p-4 sm:p-5">
              <h3 className="font-semibold text-stone-900">Student participation</h3>
              <p className="mt-1 text-xs text-stone-500">
                Students with a completed assessment, compared with all participants.
              </p>
              <div className="mt-5 space-y-4">
                {metrics.map((metric) => {
                  const value = metric.value ?? 0;
                  const percent = stats?.students ? Math.min(100, (value / stats.students) * 100) : 0;
                  return (
                    <div key={metric.title}>
                      <div className="mb-1.5 flex justify-between gap-3 text-xs">
                        <span className="font-medium text-stone-700">{metric.title}</span>
                        <span className="font-semibold text-amber-800">{metric.value ?? "—"}</span>
                      </div>
                      <div className="h-2.5 overflow-hidden rounded-full bg-[#f2e9dc]">
                        <div className="h-full rounded-full bg-amber-700" style={{ width: `${percent}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="rounded-xm border border-[#eee4d3] bg-white p-4 sm:p-5">
              <h3 className="font-semibold text-stone-900">Assessment performance</h3>
              <p className="mt-1 text-xs text-stone-500">
                Average scores for the highest and lowest performing assessments.
              </p>
              <div className="mt-5 space-y-4">
                {highlights.map(([label, item]) => (
                  <div key={label}>
                    <div className="mb-1.5 flex justify-between gap-3 text-xs">
                      <span className="min-w-0 truncate font-medium text-stone-700" title={item?.title}>
                        {label}
                        {item ? ` · ${item.title}` : ""}
                      </span>
                      <span className="shrink-0 font-semibold text-amber-800">{item ? `${item.average}%` : "—"}</span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-[#f2e9dc]">
                      <div
                        className="h-full rounded-full bg-[#c46b34]"
                        style={{ width: `${item ? Math.max(0, Math.min(100, item.average)) : 0}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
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
          <div className="flex flex-wrap items-center gap-2">
            <McqNameSortControl
              label="batches"
              value={sort}
              onChange={(value) => {
                setSort(value);
                setPage(1);
              }}
            />
            <span className="mr-1 text-xs font-medium text-stone-500">Columns</span>
            {[1, 2, 3, 4].map((n) => (
              <button
                key={n}
                aria-label={`${n} column${n > 1 ? "s" : ""}`}
                title={`${n} column${n > 1 ? "s" : ""}`}
                aria-pressed={columns === n}
                onClick={() => setColumns(n)}
                type="button"
                className={`flex h-9 min-w-9 items-center justify-center rounded-xm border px-2 text-xs font-semibold transition ${columns === n ? "border-amber-700 bg-amber-800 text-white shadow-sm" : "border-[#e7dbc7] bg-white text-stone-600 hover:border-amber-500"}`}
              >
                <span aria-hidden="true" className="flex h-4 w-5 gap-px">
                  {Array.from({ length: n }, (_, index) => (
                    <span key={index} className="h-full min-w-0 flex-1 border border-current" />
                  ))}
                </span>
              </button>
            ))}
          </div>
        </div>
        {batches.error && <McqError error={batches.error} retry={() => void batches.refetch()} />}
        {options.error && <McqError error={options.error} retry={() => void options.refetch()} />}
        {batches.isFetching && !batches.currentData && <p className="text-sm text-stone-500">Loading batches…</p>}
        {batches.currentData && !batches.currentData.items.length && (
          <p className="rounded-xm border border-dashed border-[#dfcfb3] p-8 text-center text-sm text-stone-500">
            No batches yet.
          </p>
        )}
        <div
          className={`grid grid-cols-1 gap-4 ${columns >= 2 ? "md:grid-cols-2" : ""} ${columns === 3 ? "xl:grid-cols-3" : columns === 4 ? "xl:grid-cols-4" : ""}`}
        >
          {batches.currentData?.items.map((batch) => (
            <article
              key={batch.id}
              className="min-w-0 rounded-xm border border-[#eadfca] bg-white p-5 shadow-[0_8px_24px_-20px_rgba(120,53,15,.45)]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <span className="text-xs font-semibold uppercase tracking-wider text-amber-700">Batch</span>
                  <h3 className="mt-1 break-words text-lg font-semibold text-stone-900">{batch.title}</h3>
                </div>
                {manage && canUpdate && (
                  <button
                    aria-label={`Edit ${batch.title}`}
                    className="rounded-xm p-2 text-stone-500 hover:bg-amber-50 hover:text-amber-800"
                    onClick={() => onEditBatch(batch)}
                    type="button"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                )}
              </div>
              <div className="my-4 grid grid-cols-2 gap-2">
                <div className="rounded-xm bg-[#faf6ee] p-3">
                  <UsersRound className="mb-2 h-4 w-4 text-amber-700" />
                  <p className="text-lg font-semibold">{batch.students}</p>
                  <p className="text-xs text-stone-500">Participants</p>
                </div>
                <div className="rounded-xm bg-[#faf6ee] p-3">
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
                  showLinks={manage}
                  sort={sort}
                  busy={assigning.isLoading}
                  onChange={change}
                  onResults={onResults}
                />
              ))}
              {manage && (
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <McqBatchDownload batch={batch} />
                  <button
                    className="text-xs font-semibold text-amber-800 hover:underline"
                    onClick={() => onResults(batch.id)}
                    type="button"
                  >
                    View batch results →
                  </button>
                </div>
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
  showLinks,
  sort,
  busy,
  onChange,
  onResults,
}: {
  kind: McqExamKind;
  batchId: string;
  quizzes: McqQuizOption[];
  manage: boolean;
  showLinks: boolean;
  sort: McqNameSort;
  busy: boolean;
  onChange: (id: string, batchId: string, action: "add" | "remove") => void;
  onResults: (batchId: string, quizId?: string) => void;
}) {
  const [selected, setSelected] = useState("");
  const relevant = quizzes.filter((q) => (q.kind ?? "practice") === kind);
  const sorted =
    sort === "recent"
      ? relevant
      : [...relevant].sort(
          (a, b) =>
            (sort === "name-desc" ? -1 : 1) *
            a.title.localeCompare(b.title, undefined, { sensitivity: "base", numeric: true }),
        );
  const assigned = sorted.filter((q) => (q.batchIds ?? (q.batchId ? [q.batchId] : [])).includes(batchId));
  const available = sorted.filter((q) => !assigned.includes(q));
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
            <div key={q.id} className="rounded-xm border border-[#f0e8db] bg-[#faf7f1] p-3 text-xs">
              <div className="flex items-start justify-between gap-2">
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
              {showLinks && q.slug && <AssessmentShareLink title={q.title} slug={q.slug} />}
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

function AssessmentShareLink({ title, slug }: { title: string; slug: string }) {
  const path = mcqSharePath(slug);
  async function copy() {
    try {
      await navigator.clipboard.writeText(new URL(path, window.location.origin).href);
      toast.success("Assessment link copied.");
    } catch {
      toast.error("Unable to copy the link. Open the link to copy it from your browser.");
    }
  }
  return (
    <div className="mt-3 flex min-w-0 flex-wrap items-center gap-2 border-t border-[#eadfca] pt-2.5">
      <span className="text-stone-500">Share link</span>
      <a
        className="inline-flex min-w-0 flex-1 items-center gap-1 text-amber-800 hover:underline"
        href={path}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Open share link for ${title}`}
      >
        <span className="truncate">{path}</span>
        <ExternalLink className="h-3 w-3 shrink-0" />
      </a>
      <button
        aria-label={`Copy share link for ${title}`}
        className="inline-flex shrink-0 items-center gap-1 rounded-xm border border-[#e7dbc7] bg-white px-2 py-1.5 font-semibold text-amber-900 transition hover:border-amber-500 hover:bg-amber-50"
        onClick={() => void copy()}
        type="button"
      >
        <Copy className="h-3.5 w-3.5" /> Copy
      </button>
    </div>
  );
}
