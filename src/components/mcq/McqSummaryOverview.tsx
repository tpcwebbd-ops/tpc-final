/*
|-----------------------------------------
| setting up Quiz summary charts and activity
|-----------------------------------------
*/

"use client";

import { ArrowUpRight, BookOpen, ClipboardCheck, Layers, RefreshCw, Trophy, UsersRound } from "lucide-react";
import Link from "next/link";
import { useId, useState } from "react";

import {
  MCQ_KINDS,
  MCQ_TYPES,
  mcqDashboardPaths,
  mcqDate,
  mcqExamStatus,
  type McqAttemptSummary,
  type McqDashboardSummary,
  type McqQuizOption,
} from "@/lib/dashboard/mcq-exams";
import { useGetMcqResultsQuery, useGetMcqStudentsQuery } from "@/redux/features/dashboard/mcq-exams/mcqExamsSlice";

import { McqError } from "./mcq-ui";

const panel = "min-w-0 rounded-xm border border-[#eadfca] bg-white p-4 sm:p-5";
const selectStyle =
  "cursor-pointer rounded-xm border border-[#eadfca] bg-[#fffaf3] px-2 py-1.5 text-xs font-medium text-stone-700";
const format = (value?: number) => value?.toLocaleString("en-US") ?? "—";
const queryOptions = { refetchOnMountOrArgChange: 60, refetchOnReconnect: true };

export default function McqSummaryOverview({
  stats,
  assessments,
  refreshing,
  onRefresh,
}: {
  stats?: McqDashboardSummary;
  assessments?: McqQuizOption[];
  refreshing: boolean;
  onRefresh: () => void;
}) {
  const students = useGetMcqStudentsQuery({ page: 1, sort: "recent" }, queryOptions);
  const results = useGetMcqResultsQuery({ page: 1, sort: "recent" }, queryOptions);
  const busy = refreshing || students.isFetching || results.isFetching;
  const total = students.currentData?.total;
  const unassigned = assessments?.filter((q) => !(q.batchIds?.length ?? q.batchId)).length;
  const metrics = [
    {
      title: "Total students",
      value: total,
      caption: `${format(stats?.students)} submitted at least once`,
      icon: UsersRound,
      color: "bg-amber-100 text-amber-800",
      href: mcqDashboardPaths.students,
    },
    {
      title: "Completed attempts",
      value: stats?.completedAttempts,
      caption: stats?.students
        ? `${(stats.completedAttempts / stats.students).toFixed(1)} per submitting student`
        : "Across all assessments",
      icon: ClipboardCheck,
      color: "bg-teal-100 text-teal-800",
      href: mcqDashboardPaths.results,
    },
    {
      title: "Assessments",
      value: assessments?.length,
      caption: `${format(stats?.questions)} questions`,
      icon: BookOpen,
      color: "bg-indigo-100 text-indigo-800",
      href: "#assessment-performance",
    },
    {
      title: "Batches",
      value: stats?.batches,
      caption: `${format(unassigned)} unassigned assessments`,
      icon: Layers,
      color: "bg-rose-100 text-rose-800",
      href: mcqDashboardPaths.batch,
    },
  ];

  return (
    <div className="@container space-y-5 text-stone-900">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href={mcqDashboardPaths.home} className="text-xs font-semibold uppercase tracking-[.16em] text-amber-800 hover:underline">
            Quiz
          </Link>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight">Summary</h2>
        </div>
        <button
          type="button"
          disabled={busy}
          className="secondary-button"
          onClick={() => {
            onRefresh();
            void students.refetch();
            void results.refetch();
          }}
        >
          <RefreshCw className={`size-4 ${busy ? "animate-spin" : ""}`} /> Refresh
        </button>
      </header>
      {students.error && <McqError error={students.error} retry={() => void students.refetch()} />}
      <div className="grid grid-cols-2 gap-3 @3xl:grid-cols-4">
        {metrics.map(({ title, value, caption, icon: Icon, color, href }) => (
          <Link
            key={title}
            href={href}
            className="group row-span-3 grid min-w-0 grid-rows-subgrid gap-y-1 rounded-xm border border-[#eadfca] bg-[#fffdfa] p-3 transition hover:border-amber-500 hover:bg-amber-50/60 @xl:p-4"
          >
            <div className="flex flex-col items-start gap-2 @lg:flex-row @lg:items-center">
              <span className={`grid size-8 shrink-0 place-items-center rounded-xm ${color}`}>
                <Icon className="size-4" />
              </span>
              <span className="text-sm font-medium text-stone-700">{title}</span>
              <ArrowUpRight className="ml-auto hidden size-4 text-stone-400 group-hover:text-amber-800 @5xl:block" />
            </div>
            <p className="mt-2 break-words text-3xl font-semibold tracking-tight tabular-nums">{format(value)}</p>
            <p className="text-xs text-stone-600">{caption}</p>
          </Link>
        ))}
      </div>
      <div className="grid gap-4 @3xl:grid-cols-[1.55fr_1fr]">
        <section className={panel} aria-label="Score graph">
          {results.error && <McqError error={results.error} retry={() => void results.refetch()} />}
          <ScoreGraph attempts={results.currentData?.items} loading={results.isLoading} />
        </section>
        <AssessmentPie assessments={assessments} />
      </div>
      <div className="grid gap-4 @3xl:grid-cols-2">
        <section className={panel}>
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-semibold">Recent results</h3>
            <Link className="text-xs font-semibold text-amber-800 hover:underline" href={mcqDashboardPaths.results}>
              View all results
            </Link>
          </div>
          <ul className="mt-2 divide-y divide-[#f1e9dc]">
            {results.currentData?.items.slice(0, 5).map((item) => (
              <li key={item.id} className="flex items-center gap-3 py-2.5 last:pb-0">
                <span
                  className="grid size-8 shrink-0 place-items-center rounded-full bg-[#f8f0e4] text-sm font-semibold text-amber-900"
                  aria-hidden="true"
                >
                  {item.studentName.charAt(0).toUpperCase()}
                </span>
                <div className="min-w-0 grow">
                  <p className="truncate text-sm font-medium" title={item.studentName}>
                    {item.studentName}
                  </p>
                  <p className="truncate text-xs text-stone-600" title={item.examTitle}>
                    {item.examTitle}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-sm font-semibold tabular-nums">
                    {item.score} / {item.totalMarks}
                  </p>
                  <time dateTime={item.submittedAt} className="block text-xs text-stone-500">
                    {mcqDate(item.submittedAt).split(",")[0]}
                  </time>
                </div>
              </li>
            ))}
          </ul>
          {!results.currentData?.items.length && (
            <p className="py-4 text-sm text-stone-500">{results.currentData ? "No submissions yet." : "—"}</p>
          )}
        </section>
        <section className={panel}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 font-semibold">
              <Trophy className="size-4 text-amber-700" /> Top batches
            </h3>
            <span className="text-xs text-stone-600">Average score</span>
          </div>
          <ol className="mt-2 divide-y divide-[#f1e9dc]">
            {stats?.topBatches.map((batch, index) => (
              <li key={batch.id}>
                <Link
                  href={`${mcqDashboardPaths.results}?batch=${encodeURIComponent(batch.id)}`}
                  className="group flex items-center gap-3 py-2.5 hover:text-amber-800"
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-xm bg-amber-50 text-sm font-semibold text-amber-900">
                    {index + 1}
                  </span>
                  <div className="min-w-0 grow">
                    <p className="truncate text-sm font-medium group-hover:underline" title={batch.title}>
                      {batch.title}
                    </p>
                    <p className="text-xs text-stone-600">{format(batch.students)} students</p>
                  </div>
                  <span className="text-sm font-semibold tabular-nums text-teal-800">{batch.average}%</span>
                  <ArrowUpRight className="size-4 shrink-0 text-stone-400" />
                </Link>
              </li>
            ))}
          </ol>
          {!stats?.topBatches.length && (
            <p className="py-4 text-sm text-stone-500">{stats ? "No batch submissions yet." : "—"}</p>
          )}
        </section>
      </div>
    </div>
  );
}

function ScoreGraph({ attempts, loading }: { attempts?: McqAttemptSummary[]; loading: boolean }) {
  const gradient = useId();
  const [limit, setLimit] = useState(10);
  const [selected, setSelected] = useState<string>();
  // The results endpoint returns 50 attempts in descending submission order.
  const items =
    attempts
      ?.slice(0, limit)
      .reverse()
      .filter((item) => item.totalMarks > 0) ?? [];
  const points = items.map((item, i) => ({
    item,
    x: items.length === 1 ? 50 : (i / (items.length - 1)) * 100,
    score: (item.score / item.totalMarks) * 100,
  }));
  const active = points.find((point) => point.item.id === selected) ?? points.at(-1);
  const path = points.map(({ x, score }) => `${x},${100 - score}`).join(" ");
  const average = points.length ? points.reduce((sum, point) => sum + point.score, 0) / points.length : 0;
  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-semibold">Submission scores</h3>
          <p className="mt-1 text-xs text-stone-600">
            {active
              ? `${average.toFixed(1)}% average · ${points.length} scored ${points.length === 1 ? "attempt" : "attempts"}`
              : "Scores by submission order"}
          </p>
        </div>
        <select
          aria-label="Recent submission count"
          className={selectStyle}
          value={limit}
          onChange={(event) => {
            setLimit(Number(event.target.value));
            setSelected(undefined);
          }}
        >
          {[10, 25, 50].map((n) => (
            <option value={n} key={n}>
              Last {n}
            </option>
          ))}
        </select>
      </div>
      {active ? (
        <>
          <div className="relative mr-2 mt-7 mb-10 ml-11 h-44 has-focus-visible:outline-2 has-focus-visible:outline-offset-4 has-focus-visible:outline-amber-700">
            {[0, 25, 50, 75, 100].map((tick) => (
              <div
                key={tick}
                style={{ bottom: `${tick}%` }}
                className="absolute w-full border-t border-dashed border-stone-200"
              >
                <span className="absolute right-full -translate-y-1/2 pr-2 text-xs tabular-nums text-stone-500">
                  {tick}%
                </span>
              </div>
            ))}
            {points.length > 1 && (
              <svg
                aria-hidden="true"
                className="absolute inset-0 size-full overflow-visible"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
              >
                <defs>
                  <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
                    <stop stopColor="#eba321" stopOpacity=".35" />
                    <stop offset="1" stopColor="#eba321" stopOpacity=".02" />
                  </linearGradient>
                </defs>
                <polygon points={`0,100 ${path} 100,100`} fill={`url(#${gradient})`} />
                <polyline
                  points={path}
                  fill="none"
                  stroke="#c46b0b"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
            )}
            <div className="absolute h-full border-l border-dashed border-amber-600" style={{ left: `${active.x}%` }} />
            {points.map(({ item, x, score }) => (
              <span
                key={item.id}
                aria-hidden="true"
                style={{ left: `${x}%`, bottom: `${score}%` }}
                className={`absolute -translate-x-1/2 translate-y-1/2 rounded-full ${active.item.id === item.id ? "size-3 border-2 border-white bg-amber-700 ring-2 ring-amber-600" : limit === 10 ? "size-2 border-2 border-amber-700 bg-white" : "size-1 bg-amber-700"}`}
              />
            ))}
            <input
              type="range"
              aria-label="Inspect submission"
              aria-valuetext={`${active.item.studentName}, ${active.item.examTitle}, ${active.score.toFixed(1)}%, ${mcqDate(active.item.submittedAt)}`}
              min={0}
              max={points.length - 1}
              value={points.indexOf(active)}
              onChange={(event) => setSelected(points[Number(event.target.value)].item.id)}
              onPointerMove={(event) => {
                if (event.pointerType !== "mouse") return;
                const rect = event.currentTarget.getBoundingClientRect();
                const index = Math.round(((event.clientX - rect.left) / rect.width) * (points.length - 1));
                setSelected(points[index]?.item.id);
              }}
              className="absolute inset-0 size-full cursor-crosshair opacity-0"
            />
            <div
              aria-hidden="true"
              className="absolute top-full flex w-full justify-between pt-2 text-xs text-stone-500"
            >
              {points.length > 1 && <span>Oldest shown</span>}
              <span className="ml-auto">Latest</span>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xm bg-[#fff8eb] px-3 py-2">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold" title={active.item.studentName}>
                {active.item.studentName}
              </p>
              <p className="truncate text-xs text-stone-600" title={active.item.examTitle}>
                {active.item.examTitle}
              </p>
              <p className="text-xs text-stone-500">{mcqDate(active.item.submittedAt)} Dhaka</p>
            </div>
            <div className="shrink-0 text-right">
              <p className="text-lg font-semibold tabular-nums text-amber-900">{active.score.toFixed(1)}%</p>
              <p className="text-xs text-stone-600">
                {active.item.score} / {active.item.totalMarks}
              </p>
            </div>
          </div>
        </>
      ) : (
        <p className="grid min-h-60 place-items-center text-sm text-stone-500">
          {loading ? "Loading scores…" : attempts ? "No scored submissions yet." : "Scores unavailable."}
        </p>
      )}
    </>
  );
}

function piePoint(percent: number) {
  const angle = (percent / 100) * 2 * Math.PI;
  return `${50 + 50 * Math.cos(angle)} ${50 + 50 * Math.sin(angle)}`;
}

function AssessmentPie({ assessments }: { assessments?: McqQuizOption[] }) {
  const [group, setGroup] = useState("type");
  const total = assessments?.length ?? 0;
  const categories =
    group === "type"
      ? MCQ_KINDS.map((kind) => ({
          label: MCQ_TYPES[kind].title,
          count: assessments?.filter((q) => (q.kind ?? "practice") === kind).length ?? 0,
        }))
      : (["running", "draft", "closed"] as const).map((status) => ({
          label: { running: "Running", draft: "Draft", closed: "Closed" }[status],
          count: assessments?.filter((q) => mcqExamStatus(q.status) === status).length ?? 0,
        }));
  const colors = group === "type" ? ["#e49a22", "#14877f", "#7770bf"] : ["#14877f", "#e49a22", "#8f837c"];
  const slices = categories.map(({ label, count }, index) => {
    const start = categories.slice(0, index).reduce((sum, category) => sum + category.count, 0);
    return {
      label,
      count,
      color: colors[index],
      percent: total ? (count / total) * 100 : 0,
      offset: total ? (start / total) * 100 : 0,
    };
  });
  return (
    <section className={panel}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">Assessment mix</h3>
        <select
          aria-label="Group assessments by"
          value={group}
          onChange={(event) => setGroup(event.target.value)}
          className={selectStyle}
        >
          <option value="type">By type</option>
          <option value="status">By status</option>
        </select>
      </div>
      {total ? (
        <>
          <svg
            viewBox="0 0 100 100"
            className="mx-auto my-5 size-44 max-w-full -rotate-90"
            role="img"
            aria-label={`Pie chart of ${total} assessments by ${group}`}
          >
            {slices
              .filter((slice) => slice.count)
              .map(({ label, count, color, offset, percent }) => (
                <g key={label} fill={color} className="transition-opacity hover:opacity-80">
                  <title>
                    {label} · {count} ({percent.toFixed(1)}%)
                  </title>
                  {count === total ? (
                    <circle cx="50" cy="50" r="50" />
                  ) : (
                    <path
                      d={`M 50 50 L ${piePoint(offset)} A 50 50 0 ${percent > 50 ? 1 : 0} 1 ${piePoint(offset + percent)} Z`}
                    />
                  )}
                </g>
              ))}
          </svg>
          <ul className="divide-y divide-[#f1e9dc]">
            {slices.map(({ label, count, color, percent }) => (
              <li key={label} className="flex items-center gap-2 py-2 text-sm tabular-nums last:pb-0">
                <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: color }} />
                <span className="grow text-stone-700">{label}</span>
                <strong>{format(count)}</strong>
                <span className="w-14 text-right text-xs text-stone-600">{percent.toFixed(1)}%</span>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="grid min-h-60 place-items-center text-sm text-stone-500">
          {assessments ? "No assessments yet." : "Assessment mix unavailable."}
        </p>
      )}
    </section>
  );
}
