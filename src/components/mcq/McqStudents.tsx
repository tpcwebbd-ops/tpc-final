/*
|-----------------------------------------
| setting up student assessment history and performance reports
|-----------------------------------------
*/
"use client";

import { ArrowLeft, Download, Eye, Search, UsersRound } from "lucide-react";
import { useState, type FormEvent } from "react";

import { toast } from "@/components/ui/global-toast";
import { LoadingState } from "@/components/ui/loading-state";
import { MCQ_TYPES, mcqDate, mcqDuration, type McqNameSort, type McqStudentReport } from "@/lib/dashboard/mcq-exams";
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

export default function McqStudents() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [student, setStudent] = useState("");
  const [sort, setSort] = useState<McqNameSort>("name-asc");
  const students = useGetMcqStudentsQuery({ page, q: query || undefined, sort }, { skip: !!student, refetchOnMountOrArgChange: 60, refetchOnReconnect: true });
  const report = useGetMcqStudentReportQuery(student, { skip: !student });
  function submit(event: FormEvent) {
    event.preventDefault();
    setQuery(search.trim());
    setPage(1);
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
        <label className="min-w-52 flex-1">
          <span className="sr-only">Search by name or mobile</span>
          <input
            className="input"
            maxLength={120}
            placeholder="Search by name or mobile number"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
        <button className="secondary-button" type="submit">
          <Search className="h-4 w-4" /> Search
        </button>
      </form>
      <div className="flex justify-end">
        <McqNameSortControl
          label="students"
          value={sort}
          onChange={(value) => {
            setSort(value);
            setPage(1);
          }}
        />
      </div>
      {students.error && <McqError error={students.error} retry={() => void students.refetch()} />}
      {students.isFetching && !students.currentData && <LoadingState label="Loading students" overlay />}
      {!students.isFetching && !students.error && !students.currentData?.items.length && (
        <div className="rounded-xm border border-dashed border-[#dfcfb3] p-10 text-center text-sm text-stone-500">
          No students found.
        </div>
      )}
      {!!students.currentData?.items.length && (
        <div className="overflow-x-auto rounded-xm border border-[#eadfca]">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Assessment participants</caption>
            <thead className="bg-[#faf5ec] text-stone-600">
              <tr>
                {["Student", "Mobile", "Completed attempts", "Latest activity", ""].map((label, index) => (
                  <th key={index} scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">
                    {label || <span className="sr-only">Actions</span>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {students.currentData.items.map((item) => (
                <tr key={item.mobile} className="border-t border-[#eee5d7] hover:bg-amber-50/40">
                  <td className="px-4 py-4 font-semibold text-stone-900">
                    <span className="flex items-center gap-2">
                      <UsersRound className="h-4 w-4 shrink-0 text-amber-700" />
                      {item.name}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-4 text-stone-600">{item.mobile}</td>
                  <td className="px-4 py-4 text-stone-600">{item.completedAttempts}</td>
                  <td className="whitespace-nowrap px-4 py-4 text-stone-600">{mcqDate(item.lastActivity)}</td>
                  <td className="px-4 py-4">
                    <button
                      className="secondary-button"
                      aria-label={`View ${item.name}`}
                      onClick={() => setStudent(item.mobile)}
                      type="button"
                    >
                      <Eye className="h-4 w-4" /> View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <McqPagination page={page} pageSize={25} total={students.currentData?.total ?? 0} onChange={setPage} />
    </section>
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
