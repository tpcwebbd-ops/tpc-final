/*
|-----------------------------------------
| setting up student assessment history and performance reports
|-----------------------------------------
*/
"use client";

import { ArrowLeft, Download, Eye, Search, UsersRound, X } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";

import { toast } from "@/components/ui/global-toast";
import { LoadingState } from "@/components/ui/loading-state";
import {
  MCQ_TYPES,
  mcqDate,
  mcqDuration,
  isMcqExamKind,
  type McqNameSort,
  type McqStudentReport,
  type McqStudentSummary,
} from "@/lib/dashboard/mcq-exams";
import { downloadMcqStudentReport, studentReportAverage } from "@/lib/dashboard/mcq-student-report";
import {
  useGetMcqResultQuery,
  useGetMcqStudentReportQuery,
  useGetMcqStudentsQuery,
  useLazyGetMcqResultQuery,
} from "@/redux/features/dashboard/mcq-exams/mcqExamsSlice";

import { McqError, McqPagination } from "./mcq-ui";
import McqNameSortControl from "./McqNameSort";
import McqResultView from "./McqResultView";
import { useMcqTableColumns } from "./McqTableColumns";

const pageSize = 25;
const studentColumns = {
  name: "Name",
  mobile: "Mobile",
  attempts: "Completed attempts",
  batch: "Batch",
  practice: MCQ_TYPES.practice.title,
  monthly: MCQ_TYPES.monthly.title,
  workbook: MCQ_TYPES.workbook.title,
  actions: "Actions",
};
type StudentColumn = keyof typeof studentColumns;

export default function McqStudents() {
  const columns = useMcqTableColumns("students", studentColumns);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const searchInput = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [student, setStudent] = useState("");
  const [sort, setSort] = useState<McqNameSort>("name-asc");
  const students = useGetMcqStudentsQuery(
    { page, q: query || undefined, sort },
    { skip: !!student, refetchOnMountOrArgChange: 60, refetchOnReconnect: true },
  );
  const report = useGetMcqStudentReportQuery(student, { skip: !student });
  function submit(event: FormEvent) {
    event.preventDefault();
    setQuery(search.trim());
    setPage(1);
  }
  function clearSearch() {
    setSearch("");
    setQuery("");
    setPage(1);
    searchInput.current?.focus();
  }
  if (student)
    return (
      <section className="space-y-5">
        {!report.currentData && (
          <button className="secondary-button" onClick={() => setStudent("")} type="button">
            <ArrowLeft className="h-4 w-4" /> Back to students
          </button>
        )}
        {report.isFetching && !report.currentData && <LoadingState label="Loading student report" overlay />}
        {report.error && <McqError error={report.error} retry={() => void report.refetch()} />}
        {report.currentData && (
          <StudentReport key={student} report={report.currentData} onBack={() => setStudent("")} />
        )}
      </section>
    );
  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.16em] text-amber-700">Student records</p>
        </div>
        <span className="rounded-full bg-amber-50 px-3 py-1 text-sm font-medium text-amber-900">
          {students.currentData?.total ?? "—"} students
        </span>
      </div>
      <form onSubmit={submit} className="flex flex-wrap gap-2">
        <div className="relative min-w-52 flex-1">
          <input
            ref={searchInput}
            aria-label="Search by name or mobile"
            className="input pr-11"
            maxLength={120}
            placeholder="Name or mobile number"
            value={search}
            onChange={(event) => (event.target.value ? setSearch(event.target.value) : clearSearch())}
          />
          {search && (
            <button
              type="button"
              aria-label="Clear search"
              className="absolute top-1/2 right-1 flex size-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-stone-500 hover:bg-amber-100 hover:text-stone-900 focus-visible:outline-amber-700"
              onClick={clearSearch}
            >
              <X className="size-4" />
            </button>
          )}
        </div>
        <button className="secondary-button" type="submit">
          <Search className="h-4 w-4" /> Search
        </button>
      </form>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-stone-600">
          Batch progress shows completed / total. Each assessment counts once per batch.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          {columns.controls}
          <McqNameSortControl
            label="students"
            value={sort}
            onChange={(value) => {
              setSort(value);
              setPage(1);
            }}
          />
        </div>
      </div>
      {students.error && <McqError error={students.error} retry={() => void students.refetch()} />}
      {students.isFetching && !students.currentData && <LoadingState label="Loading students" overlay />}
      {!students.isFetching && !students.error && !students.currentData?.items.length && (
        <div className="rounded-xm border border-dashed border-[#dfcfb3] p-10 text-center text-sm text-stone-500">
          No students found.
        </div>
      )}
      {!!students.currentData?.items.length && (
        <div className="lg:overflow-x-auto lg:rounded-xm lg:border lg:border-[#eadfca]">
          <table className="w-full text-left text-sm max-lg:block max-lg:space-y-3">
            <caption className="sr-only">Assessment participants</caption>
            <thead className="bg-[#faf5ec] text-stone-600 max-lg:sr-only">
              <tr className="[&>th]:p-3 [&>th]:font-semibold">
                <th scope="col" className="sticky left-0 bg-[#faf5ec]">
                  SL
                </th>
                {columns.visible.map((key) => (
                  <th key={key} scope="col" className={isMcqExamKind(key) || key === "attempts" ? "text-center" : ""}>
                    {key === "actions" ? <span className="sr-only">Actions</span> : studentColumns[key]}
                  </th>
                ))}
              </tr>
            </thead>
            {students.currentData.items.map((item, index) => (
              <StudentRows
                key={item.mobile}
                columns={columns.visible}
                serial={(page - 1) * pageSize + index + 1}
                student={item}
                onView={() => setStudent(item.mobile)}
              />
            ))}
          </table>
        </div>
      )}
      <McqPagination page={page} pageSize={pageSize} total={students.currentData?.total ?? 0} onChange={setPage} />
    </section>
  );
}

function StudentRows({
  student,
  columns,
  serial,
  onView,
}: {
  student: McqStudentSummary;
  columns: StudentColumn[];
  serial: number;
  onView: () => void;
}) {
  const showBatches = columns.some((key) => key === "batch" || isMcqExamKind(key));
  const rows = showBatches && student.batches.length ? student.batches : [null];
  const shared = {
    name: (
      <td key="name" rowSpan={rows.length} className="font-semibold text-stone-900 max-lg:flex-[1_1_70%] lg:p-3">
        <span className="flex items-center gap-2 wrap-anywhere">
          <UsersRound className="size-4 shrink-0 text-amber-700" />
          {student.name}
        </span>
      </td>
    ),
    mobile: (
      <td key="mobile" rowSpan={rows.length} className="whitespace-nowrap tabular-nums max-lg:flex-[1_1_70%] lg:p-3">
        {student.mobile}
      </td>
    ),
    attempts: (
      <td key="attempts" rowSpan={rows.length} className="tabular-nums max-lg:flex-[1_1_70%] lg:p-3 lg:text-center">
        <span className="lg:hidden">Completed attempts · </span>
        {student.completedAttempts}
      </td>
    ),
    actions: (
      <td key="actions" rowSpan={rows.length} className="text-right lg:p-3">
        <button className="secondary-button" aria-label={`View ${student.name}`} onClick={onView} type="button">
          <Eye className="size-4" /> View
        </button>
      </td>
    ),
  };
  return (
    <tbody className="border-[#eadfca] text-stone-600 hover:bg-amber-50/40 max-lg:block max-lg:rounded-xm max-lg:border lg:border-t">
      {rows.map((batch, index) => (
        <tr
          key={batch?.id ?? "none"}
          className="border-[#eee5d7] not-first:border-t max-lg:flex max-lg:flex-wrap max-lg:items-center max-lg:gap-y-2 max-lg:p-3"
        >
          {index === 0 && (
            <th
              scope="rowgroup"
              rowSpan={rows.length}
              className="bg-[#fffaf0] font-medium text-amber-900 tabular-nums max-lg:mr-2 max-lg:rounded-sm max-lg:px-2 max-lg:py-1 lg:sticky lg:left-0 lg:w-12 lg:p-3"
            >
              <span className="lg:hidden">#</span>
              {serial}
            </th>
          )}
          {columns.map((key) => {
            if (key === "batch")
              return (
                <td
                  key={key}
                  className="basis-full wrap-anywhere font-medium text-stone-800 max-lg:bg-amber-50 max-lg:p-2 lg:p-3"
                >
                  {batch?.title ?? "No batch"}
                </td>
              );
            if (!isMcqExamKind(key)) return index === 0 ? shared[key] : null;
            const count = batch?.progress[key];
            const complete = count && count.total > 0 && count.completed === count.total;
            return (
              <td
                key={key}
                className="flex flex-col justify-between gap-1 text-center tabular-nums max-lg:flex-[1_1_33%] lg:table-cell lg:p-3"
              >
                <span className="text-xs lg:hidden">{studentColumns[key]}</span>
                <span className={complete ? "font-semibold text-emerald-700" : "font-medium"}>
                  {count ? `${count.completed} / ${count.total}` : "—"}
                </span>
              </td>
            );
          })}
        </tr>
      ))}
    </tbody>
  );
}

function StudentReport({ report, onBack }: { report: McqStudentReport; onBack: () => void }) {
  const [selected, setSelected] = useState<{ id: string; examId: string } | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [getResult] = useLazyGetMcqResultQuery();
  const detail = useGetMcqResultQuery(
    { id: selected?.examId ?? "", attemptId: selected?.id ?? "" },
    { skip: !selected },
  );
  async function download() {
    setDownloading(true);
    try {
      const results = [];
      for (const result of report.results) {
        results.push(await getResult({ id: result.examId, attemptId: result.id }).unwrap());
      }
      await downloadMcqStudentReport(report, results);
    } catch {
      toast.error("Could not create the student PDF. Please try again.");
    } finally {
      setDownloading(false);
    }
  }
  if (selected)
    return (
      <div className="space-y-4">
        <button className="secondary-button" onClick={() => setSelected(null)} type="button">
          Back to student report
        </button>
        {detail.isFetching && !detail.currentData && <LoadingState label="Loading result" overlay />}
        {detail.error && <McqError error={detail.error} retry={() => void detail.refetch()} />}
        {detail.currentData && <McqResultView result={detail.currentData} detail={detail.currentData} />}
      </div>
    );
  const average = studentReportAverage(report);
  const metrics = [
    ["Completed attempts", report.results.length],
    ["Assessments taken", new Set(report.results.map((result) => result.examId)).size],
    ["Average score", average === null ? "—" : `${average}%`],
  ];
  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-wrap items-center gap-4">
          <button className="secondary-button" onClick={onBack} type="button">
            <ArrowLeft className="h-4 w-4" /> Back to students
          </button>
          <p className="text-xs font-bold uppercase tracking-[.16em] text-amber-700">Student performance</p>
        </div>
        <button className="primary-button" disabled={downloading} onClick={() => void download()} type="button">
          <Download className="h-4 w-4" /> {downloading ? "Creating PDF…" : "Download all results PDF"}
        </button>
      </header>
      <div>
        <h2 className="break-words text-3xl font-bold tracking-tight text-stone-900 sm:text-4xl">{report.name}</h2>
        <p className="mt-2 text-sm text-stone-500">{report.mobile}</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {metrics.map(([label, value]) => (
          <div key={label} className="rounded-xm border border-[#eadfca] bg-[#fffdfa] p-4">
            <p className="text-sm font-medium text-stone-500">{label}</p>
            <p className="mt-2 text-2xl font-semibold text-stone-900">{value}</p>
          </div>
        ))}
      </div>
      <p className="text-xs text-stone-500">
        Average score is based on every completed attempt. Dates and times use Bangladesh time.
      </p>
      <div>
        <h3 className="text-lg font-semibold text-stone-900">All results</h3>
        <p className="mt-1 text-sm text-stone-500">
          All completed attempts for Practice Quiz, Monthly Test and Word Book.
        </p>
      </div>
      {!report.results.length && (
        <div className="rounded-xm border border-dashed border-[#dfcfb3] p-8 text-center text-sm text-stone-500">
          No completed results yet.
        </div>
      )}
      {report.results.map((result) => (
        <article
          key={result.id}
          className="flex flex-wrap items-center gap-4 rounded-xm border border-[#eadfca] bg-white p-4"
        >
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="break-words font-semibold text-stone-900">{result.examTitle}</h4>
              <span className="rounded-full bg-amber-50 px-2 py-1 text-xs font-medium text-amber-800">
                {MCQ_TYPES[result.kind].label}
              </span>
            </div>
            <p className="mt-2 text-sm text-stone-500">
              {result.batchTitle ?? "Batch not recorded"} | Attempt {result.attemptNumber} ·{" "}
              {mcqDate(result.submittedAt)} · {mcqDuration(result.totalTimeMs)}
            </p>
          </div>
          <div className="text-right">
            <p className="font-semibold text-amber-900">
              {result.score} / {result.totalMarks}
            </p>
            <p className="text-xs text-stone-500">
              {result.totalMarks ? Math.round((result.score / result.totalMarks) * 1000) / 10 : 0}%
            </p>
          </div>
          <button
            className="secondary-button"
            onClick={() => setSelected({ id: result.id, examId: result.examId })}
            type="button"
          >
            <Eye className="h-4 w-4" /> View result
          </button>
        </article>
      ))}
    </div>
  );
}
