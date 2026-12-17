/*
|-----------------------------------------
| setting up McqDashboardSummary.tsx for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
| @copyright: Toufiquer, 9 December, 2026
|-----------------------------------------
*/

"use client";

import { ArrowRight, BookOpen, CalendarDays, NotebookPen, ChevronDown, Copy, ExternalLink, Pencil, Plus, Trophy, UsersRound } from "lucide-react";
import Link from "next/link";
import { lazy, Suspense, useState } from "react";

import { useConfirmDelete } from "@/components/confirm-delete-provider";
import { toast } from "@/components/ui/global-toast";
import { LoadingState } from "@/components/ui/loading-state";
import { MCQ_KINDS, MCQ_TYPES } from "@/lib/dashboard/mcq-exams";
import type { McqBatchOption, McqExamKind, McqNameSort, McqQuizOption } from "@/lib/dashboard/mcq-exams";
import { mcqSharePath } from "@/lib/dashboard/mcq-short-link";
import {
  useAssignMcqExamMutation,
  useGetMcqBatchesQuery,
  useGetMcqQuizOptionsQuery,
  useGetMcqSummaryQuery,
} from "@/redux/features/dashboard/mcq-exams/mcqExamsSlice";

import { McqError, McqPagination, mcqApiError } from "./mcq-ui";
import McqAssessmentPicker from "./McqAssessmentPicker";
import { McqBatchDownload } from "./McqDownload";
import McqNameSortControl from "./McqNameSort";

const McqSummaryOverview = lazy(() => import("./McqSummaryOverview"));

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
  const [linkPages, setLinkPages] = useState({ practice: 1, monthly: 1, workbook: 1 });
  const [picker, setPicker] = useState<{ batch: McqBatchOption; kind: McqExamKind } | null>(null);
  const [columns, setColumns] = useState(1);
  const [sort, setSort] = useState<McqNameSort>("name-asc");
  const batches = useGetMcqBatchesQuery({ page, sort }, { refetchOnMountOrArgChange: 60, refetchOnReconnect: true });
  const options = useGetMcqQuizOptionsQuery(undefined, { refetchOnMountOrArgChange: 60, refetchOnReconnect: true });
  const summary = useGetMcqSummaryQuery(undefined, { refetchOnMountOrArgChange: 60, refetchOnReconnect: true });
  const [assign, assigning] = useAssignMcqExamMutation();
  const confirm = useConfirmDelete();
  const stats = summary.currentData;
  const loading =
    (batches.isFetching && !batches.currentData) ||
    (options.isFetching && !options.currentData) ||
    (!manage && summary.isFetching && !stats);
  async function remove(id: string, batchId: string) {
    const assessment = options.currentData?.find((item) => item.id === id);
    const batch = batches.currentData?.items.find((item) => item.id === batchId);
    if (
      !(await confirm(
        `Remove "${assessment?.title ?? "this assessment"}" from "${batch?.title ?? "this batch"}"? Its batch link will stop working. The assessment and existing results will remain.`,
        { confirmLabel: "Remove" },
      ))
    ) return;
    try {
      await assign({ id, batchId, action: "remove" }).unwrap();
      toast.success("Assessment removed from batch.");
    } catch (error) {
      toast.error(mcqApiError(error));
    }
  }
  return (
    <div className="space-y-7">
      {loading && <LoadingState label={manage ? "Loading batches" : "Loading summary"} overlay />}
      {!manage && (
        <>
          {summary.error && <McqError error={summary.error} retry={() => void summary.refetch()} />}
          <Suspense fallback={<div className="h-96 animate-pulse rounded-xm bg-stone-50" />}>
            <McqSummaryOverview
              stats={stats}
              assessments={options.currentData}
              refreshing={summary.isFetching || options.isFetching || batches.isFetching}
              onRefresh={() => {
                void summary.refetch();
                void options.refetch();
                void batches.refetch();
              }}
            />
          </Suspense>
          <section id="assessment-performance" className="@container scroll-mt-24 space-y-4">
            <div>
              <h2 className="text-xl font-semibold text-stone-900">Assessment performance</h2>
              <p className="mt-1 text-sm text-stone-600">
                Attendance counts unique students who submitted. Averages use each student’s latest submission per
                assessment.
              </p>
            </div>
            <div className="grid items-start gap-4 @3xl:grid-cols-3">
              {MCQ_KINDS.map((kind) => {
                const [attendance, highest, lowest] = (
                  {
                    practice: [stats?.practiceStudents, stats?.bestPractice, stats?.worstPractice],
                    monthly: [stats?.monthlyStudents, stats?.bestMonthly, stats?.worstMonthly],
                    workbook: [stats?.workbookStudents, stats?.bestWorkbook, stats?.worstWorkbook],
                  } as const
                )[kind];
                const assessments = (options.currentData ?? [])
                  .filter((quiz) => (quiz.kind ?? "practice") === kind)
                  .sort((a, b) => a.title.localeCompare(b.title, undefined, { sensitivity: "base", numeric: true }));
                const linkPage = Math.min(linkPages[kind], Math.max(1, Math.ceil(assessments.length / 25)));
                const percent =
                  stats?.students && attendance != null ? Math.round((100 * attendance) / stats.students) : 0;
                const Icon = { practice: BookOpen, monthly: CalendarDays, workbook: NotebookPen }[kind];
                return (
                  <article key={kind} className="min-w-0 rounded-xm border border-[#eadfca] bg-white">
                    <div className="space-y-4 p-4">
                      <Link
                        className="flex items-center gap-2 font-semibold text-stone-900 hover:text-amber-800"
                        href={`/dashboard/practice-quiz/${MCQ_TYPES[kind].path}`}
                      >
                        <Icon className="size-4 text-amber-800" />
                        {MCQ_TYPES[kind].title}
                        <ArrowRight className="ml-auto size-4" />
                      </Link>
                      <div>
                        <div className="flex flex-wrap justify-between gap-1 text-xs text-stone-600">
                          <span>{MCQ_TYPES[kind].title} attendance</span>
                          <strong className="text-stone-900">
                            {attendance != null && stats?.students
                              ? `${attendance} of ${stats.students} · ${percent}%`
                              : (attendance ?? "—")}
                          </strong>
                        </div>
                        <div className="mt-2 h-2 rounded-full bg-stone-100">
                          <div className="h-full rounded-full bg-amber-600" style={{ width: `${percent}%` }} />
                        </div>
                      </div>
                      {(
                        [
                          ["Highest average", highest],
                          ["Lowest average", lowest],
                        ] as const
                      ).map(([label, item]) => (
                        <div key={label} className="flex items-end justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs text-stone-500">{label}</p>
                            <p className="truncate text-sm font-medium text-stone-800" title={item?.title}>
                              {item?.title ?? (stats ? "No results yet" : "—")}
                            </p>
                          </div>
                          <span className="text-sm font-semibold tabular-nums">{item ? `${item.average}%` : "—"}</span>
                        </div>
                      ))}
                    </div>
                    {options.currentData && (
                      <details className="group border-t border-[#eee2d1] bg-[#fffaf3] px-4">
                        <summary className="flex cursor-pointer list-none items-center justify-between gap-1 py-3 text-sm font-medium text-amber-900 [&::-webkit-details-marker]:hidden">
                          {MCQ_TYPES[kind].label} links ({assessments.length})
                          <ChevronDown className="size-4 transition group-open:rotate-180" />
                        </summary>
                        <div className="space-y-3 pb-4">
                          {assessments.slice((linkPage - 1) * 25, linkPage * 25).map((quiz) => (
                            <div key={quiz.id} className="rounded-xm border border-[#f0e8db] bg-white p-3 text-xs">
                              <p className="break-words font-medium text-stone-800">{quiz.title}</p>
                              <AssessmentShareLink
                                kind={kind}
                                title={quiz.title}
                                slug={quiz.slug}
                                quizCode={quiz.shortCode}
                                shareAlias={quiz.shareAlias}
                              />
                            </div>
                          ))}
                          {!assessments.length && <p className="text-xs text-stone-500">No assessments available.</p>}
                          <McqPagination
                            page={linkPage}
                            pageSize={25}
                            total={assessments.length}
                            onChange={(value) => setLinkPages((pages) => ({ ...pages, [kind]: value }))}
                          />
                        </div>
                      </details>
                    )}
                  </article>
                );
              })}
            </div>
            <p className="text-xs text-stone-500">
              These links record submissions without a batch. For batch-specific links, use Batch Summary below.
            </p>
          </section>
        </>
      )}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold text-stone-900">Batch Summary</h2>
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
        {batches.currentData && !batches.currentData.items.length && (
          <p className="rounded-xm border border-dashed border-[#dfcfb3] p-8 text-center text-sm text-stone-500">
            No batches yet.
          </p>
        )}
        <div
          className={`grid grid-cols-1 gap-4 ${columns >= 2 ? "md:grid-cols-2" : ""} ${columns === 3 ? "xl:grid-cols-3" : columns === 4 ? "xl:grid-cols-4" : ""}`}
        >
          {batches.currentData?.items.map((batch) => batch.pending ? (
            <article key={batch.id} className="rounded-xm border border-[#eadfca] bg-white p-5">
              <h3 className="break-words font-semibold">{batch.title}</h3>
              <p className="mt-2 text-sm text-stone-500" role="status">Saving batch…</p>
            </article>
          ) : (
            <article
              key={batch.id}
              className="@container flex min-w-0 flex-col overflow-hidden rounded-xm border border-[#eadfca] bg-white shadow-[0_12px_30px_-22px_rgba(120,53,15,.5)] transition hover:border-amber-400 hover:shadow-lg"
            >
              <div className="bg-gradient-to-br from-[#f4dfc7] via-[#f7e8d5] to-[#f9efdf] p-5 text-stone-900">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="min-w-0 break-words text-lg font-semibold leading-snug">{batch.title}</h3>
                  {manage && canUpdate && (
                    <button
                      aria-label={`Edit ${batch.title}`}
                      className="shrink-0 rounded-xm p-2 text-amber-900 transition hover:bg-white/60 hover:text-amber-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-800"
                      onClick={() => onEditBatch(batch)}
                      type="button"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <div className="mt-5 grid grid-cols-1 gap-2 @sm:grid-cols-2">
                  <div className="min-w-0 rounded-xm border border-white/70 bg-white/50 p-3">
                    <p className="flex items-center gap-2 text-xs font-medium text-amber-900">
                      <UsersRound className="h-4 w-4 shrink-0" aria-hidden="true" /> Participants
                    </p>
                    <p className="mt-2 text-2xl font-semibold leading-none">{batch.students}</p>
                    <p className="mt-1.5 text-xs text-stone-600">Students participated</p>
                  </div>
                  <div className="min-w-0 rounded-xm border border-white/70 bg-white/50 p-3">
                    <p className="flex items-center gap-2 text-xs font-medium text-amber-900">
                      <Trophy className="h-4 w-4 shrink-0" aria-hidden="true" /> Top performer
                    </p>
                    <p className="mt-2 break-words text-sm font-semibold leading-snug">
                      {batch.topStudent?.name ?? "No results yet"}
                    </p>
                    {batch.topStudent ? (
                      <div className="mt-2">
                        <div className="mb-1 flex items-center justify-between gap-2 text-xs text-stone-600">
                          <span>Average score</span>
                          <span className="font-semibold text-amber-900">{Math.round(batch.topStudent.average)}%</span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-amber-900/15" aria-hidden="true">
                          <div
                            className="h-full rounded-full bg-amber-700"
                            style={{ width: `${Math.max(0, Math.min(100, batch.topStudent.average))}%` }}
                          />
                        </div>
                      </div>
                    ) : (
                      <p className="mt-1.5 text-xs text-stone-600">Average score unavailable</p>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex flex-1 flex-col p-4">
                <div className={manage ? "mb-4 space-y-2" : "space-y-2"}>
                  {MCQ_KINDS.map((kind) => (
                    <AssessmentSection
                      key={kind}
                      kind={kind}
                      batchId={batch.id}
                      batchCode={batch.shortCode}
                      quizzes={options.currentData ?? []}
                      manage={manage && canUpdate}
                      showLinks
                      sort={sort}
                      busy={assigning.isLoading}
                      onChoose={() => setPicker({ batch, kind })}
                      onRemove={(id) => void remove(id, batch.id)}
                      onResults={onResults}
                    />
                  ))}
                </div>
                {!manage && (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#f0e8db] pt-3 text-xs text-stone-600">
                    <span>
                      {batch.quizCount} assessments · {batch.questionCount} questions · {batch.completedAttempts}{" "}
                      submissions
                    </span>
                    <button
                      type="button"
                      onClick={() => onResults(batch.id)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-900 hover:underline"
                    >
                      View batch results <ArrowRight className="size-4" aria-hidden="true" />
                    </button>
                  </div>
                )}
                {manage && (
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-[#f0e8db] pt-4">
                    <button
                      className="inline-flex items-center gap-1.5 py-2 text-xs font-semibold text-amber-900 hover:underline"
                      onClick={() => onResults(batch.id)}
                      type="button"
                    >
                      View batch results <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <div className="ml-auto">
                      <McqBatchDownload batch={batch} />
                    </div>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
        <McqPagination page={page} pageSize={25} total={batches.currentData?.total ?? 0} onChange={setPage} />
        <p className="text-xs text-stone-500">
          Shared assessments appear in every assigned batch. Participation and performance reflect submissions made
          through each batch’s links.
        </p>
        {manage && canCreate && (
          <div className="flex flex-wrap gap-2">
            {MCQ_KINDS.map((kind) => (
              <button key={kind} className="secondary-button" onClick={() => onNewQuiz(kind)} type="button">
                <Plus className="h-4 w-4" /> Create {MCQ_TYPES[kind].action}
              </button>
            ))}
          </div>
        )}
      </section>
      {manage && canUpdate && picker && (
        <McqAssessmentPicker
          batch={picker.batch}
          initialKind={picker.kind}
          onAdd={async (id) => {
            await assign({ id, batchId: picker.batch.id, action: "add" }).unwrap();
          }}
          onClose={() => setPicker(null)}
        />
      )}
    </div>
  );
}

function AssessmentSection({
  kind,
  batchId,
  batchCode,
  quizzes,
  manage,
  showLinks,
  sort,
  busy,
  onChoose,
  onRemove,
  onResults,
}: {
  kind: McqExamKind;
  batchId: string;
  batchCode?: string;
  quizzes: McqQuizOption[];
  manage: boolean;
  showLinks: boolean;
  sort: McqNameSort;
  busy: boolean;
  onChoose: () => void;
  onRemove: (id: string) => void;
  onResults: (batchId: string, quizId?: string) => void;
}) {
  const Icon = { practice: BookOpen, monthly: CalendarDays, workbook: NotebookPen }[kind];
  const [assessmentPage, setAssessmentPage] = useState(1);
  const relevant = quizzes.filter(
    (q) => (q.kind ?? "practice") === kind && (q.batchIds ?? (q.batchId ? [q.batchId] : [])).includes(batchId),
  );
  const assigned =
    sort === "recent"
      ? relevant
      : [...relevant].sort(
          (a, b) =>
            (sort === "name-desc" ? -1 : 1) *
            a.title.localeCompare(b.title, undefined, { sensitivity: "base", numeric: true }),
        );
  const currentPage = Math.min(assessmentPage, Math.max(1, Math.ceil(assigned.length / 25)));
  return (
    <details className="group rounded-xm border border-[#eee2d1] bg-[#fffaf3] px-3 transition open:bg-white">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 py-3 text-sm font-semibold text-stone-800 [&::-webkit-details-marker]:hidden">
        <span className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xm bg-[#f5e8d5] text-amber-800">
            <Icon className="h-4 w-4" aria-hidden="true" />
          </span>
          {MCQ_TYPES[kind].plural}
        </span>
        <span className="flex shrink-0 items-center gap-2 text-xs font-medium text-stone-500">
          <span className="rounded-full bg-white px-2 py-1 text-stone-700">{assigned.length}</span>
          <ChevronDown className="h-4 w-4 transition group-open:rotate-180" />
        </span>
      </summary>
      <div className="space-y-2 border-t border-[#f0e8db] pb-3 pt-3">
        {manage && (
          <button
            type="button"
            aria-haspopup="dialog"
            className="secondary-button w-full justify-center sm:w-auto"
            onClick={onChoose}
            disabled={busy}
          >
            <Plus className="size-4" aria-hidden="true" /> Choose an assessment
          </button>
        )}
        {assigned.length ? (
          assigned.slice((currentPage - 1) * 25, currentPage * 25).map((q) => (
            <div key={q.id} className="flex min-w-0 flex-col gap-3 @2xl:flex-row @2xl:items-center rounded-xm border border-[#f0e8db] bg-[#faf7f1] p-3 text-xs transition hover:border-amber-300 hover:bg-amber-50/50">
              <button className="min-w-24 flex-1 truncate text-left font-medium text-amber-900 hover:underline"
                onClick={() => onResults(batchId, q.id)} type="button" title={q.title}>{q.title}</button>
              {showLinks && q.slug && batchCode && (
                <AssessmentShareLink
                  kind={kind}
                  title={q.title}
                  slug={q.slug}
                  quizCode={
                    q.batchLinkNumbers
                      ? q.batchLinkNumbers[batchId]?.toString(36).toUpperCase().padStart(3, "0")
                      : q.shortCode
                  }
                  batchCode={batchCode}
                  shareAlias={q.shareAlias}
                  inline
                  onRemove={manage ? () => onRemove(q.id) : undefined}
                  busy={busy}
                />
              )}
              {manage && !(showLinks && q.slug && batchCode) && (
                <button disabled={busy} onClick={() => onRemove(q.id)} className="shrink-0 text-stone-500 hover:text-red-700" type="button">Remove</button>
              )}
            </div>
          ))
        ) : (
          <p className="text-xs text-stone-500">No assessments assigned.</p>
        )}
        <McqPagination page={currentPage} pageSize={25} total={assigned.length} onChange={setAssessmentPage} />
      </div>
    </details>
  );
}

function AssessmentShareLink({
  kind,
  title,
  slug,
  quizCode,
  batchCode,
  shareAlias,
  inline = false,
  onRemove,
  busy = false,
}: {
  kind: McqExamKind;
  title: string;
  slug: string;
  quizCode?: string;
  batchCode?: string;
  shareAlias?: string;
  inline?: boolean;
  onRemove?: () => void;
  busy?: boolean;
}) {
  const path = mcqSharePath(slug, quizCode, batchCode, shareAlias, kind);
  async function copy() {
    try {
      await navigator.clipboard.writeText(new URL(path, window.location.origin).href);
      toast.success("Assessment link copied.");
    } catch {
      toast.error("Unable to copy the link. Open the link to copy it from your browser.");
    }
  }
  return (
    <div className={inline ? "flex min-w-0 flex-wrap items-center gap-2 @2xl:flex-[2]" : "mt-3 flex min-w-0 flex-wrap items-center gap-2 border-t border-[#eadfca] pt-2.5"}>
      <span className={inline ? "hidden text-stone-500 @md:inline" : "text-stone-500"}>Share link</span>
      <a
        className="inline-flex min-w-24 flex-1 items-center gap-1 text-amber-800 hover:underline"
        href={path}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Open share link for ${title}`}
      >
        <span className="truncate">{path}</span>
        <ExternalLink className="h-3 w-3 shrink-0" />
      </a>
      {onRemove && <button disabled={busy} onClick={onRemove} className="shrink-0 text-stone-500 hover:text-red-700" type="button">Remove</button>}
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
