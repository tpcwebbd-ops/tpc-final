/*
|-----------------------------------------
| setting up public student result search interface
|-----------------------------------------
*/

"use client";

import { Dialog } from "@base-ui/react/dialog";
import { CheckCircle2, ClipboardList, Clock3, Eye, Phone, Search, UserRound, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";

import McqResultView from "@/components/mcq/McqResultView";
import { LoadingState } from "@/components/ui/loading-state";
import { mcqDate, mcqDuration, type McqPublicStudentBatch, type McqResult, type McqStudentReport, type McqStudentResult } from "@/lib/dashboard/mcq-exams";

type PublicReport = McqStudentReport & { batches: McqPublicStudentBatch[] };

export default function StudentResultSearch() {
  const [mobile, setMobile] = useState("");
  const [report, setReport] = useState<PublicReport | null>(null);
  const [selected, setSelected] = useState<McqStudentResult | null>(null);
  const [detail, setDetail] = useState<McqResult | null>(null);
  const [error, setError] = useState("");
  const [detailError, setDetailError] = useState("");
  const [loading, setLoading] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [searchOpen, setSearchOpen] = useState(false);
  const detailRequest = useRef(0);

  useEffect(() => {
    if (seconds <= 0) return;
    const timer = window.setTimeout(() => setSeconds((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [seconds]);

  async function lookup(payload: Record<string, string>) {
    const response = await fetch("/api/result/student/v1", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      cache: "no-store",
      body: JSON.stringify(payload),
    });
    const data = await response.json().catch(() => ({}));
    if (response.status === 429) {
      const delay = Number(response.headers.get("Retry-After"));
      const wait = Number.isFinite(delay) && delay > 0 ? delay : 60;
      setSeconds(wait);
      throw new Error("Too many requests. Please wait before trying again.");
    }
    if (!response.ok) throw new Error(data.error || "Could not load results. Please try again.");
    return data;
  }

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!/^\d{11}$/.test(mobile)) {
      setError("Please enter exactly 11 digits.");
      return;
    }
    setLoading(true);
    try {
      setReport(await lookup({ mobile }) as PublicReport);
      setSearchOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load results. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function viewResult(result: McqStudentResult) {
    if (!report || seconds > 0) return;
    const requestId = ++detailRequest.current;
    setSelected(result);
    setDetail(null);
    setDetailError("");
    setDetailLoading(true);
    try {
      const resultDetail = await lookup({ mobile: report.mobile, examId: result.examId, attemptId: result.id }) as McqResult;
      if (detailRequest.current === requestId) setDetail(resultDetail);
    } catch (err) {
      if (detailRequest.current === requestId) setDetailError(err instanceof Error ? err.message : "Could not load this result.");
    } finally {
      if (detailRequest.current === requestId) setDetailLoading(false);
    }
  }

  const assigned = report?.batches.flatMap((batch) => batch.quizzes) ?? [];
  const completedCount = assigned.filter((quiz) => quiz.participation === "completed").length;
  const progressCount = assigned.filter((quiz) => quiz.participation === "in-progress").length;
  const pendingCount = assigned.filter((quiz) => quiz.participation === "not-started").length;
  const summary = [
    { label: "Assigned", value: assigned.length, icon: ClipboardList, color: "bg-amber-50 text-amber-800" },
    { label: "Completed", value: completedCount, icon: CheckCircle2, color: "bg-emerald-50 text-emerald-700" },
    { label: "In progress", value: progressCount, icon: Clock3, color: "bg-blue-50 text-blue-700" },
    { label: "Not attended", value: pendingCount, icon: ClipboardList, color: "bg-stone-100 text-stone-700" },
  ];

  const searchForm = (
    <form className="mt-5 space-y-4" onSubmit={search} noValidate>
      <label className="block text-sm font-medium text-stone-700" htmlFor="student-mobile">Mobile number</label>
      <input id="student-mobile" type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="017........"
        value={mobile} onChange={(event) => setMobile(event.target.value)} aria-invalid={!!error}
        aria-describedby={error ? "student-search-error" : undefined}
        className="w-full rounded-xm border border-[#dfcfb3] bg-white px-4 py-3 text-stone-900 outline-none focus:border-amber-700 focus:ring-2 focus:ring-amber-200" />
      <button type="submit" disabled={loading || seconds > 0} className="primary-button w-full justify-center disabled:cursor-not-allowed disabled:opacity-60">
        <Search className="h-4 w-4" /> {loading ? "Searching..." : "Search"}
      </button>
      {error && <p id="student-search-error" role="alert" className="text-sm text-red-700">{error}</p>}
      {seconds > 0 && <p role="status" className="text-sm text-amber-800">Try again in {seconds} seconds.</p>}
    </form>
  );

  function batchQuizzes(participation: "in-progress" | "not-started", title: string, empty: string) {
    if (!report) return null;
    const batches = report.batches.map((batch) => ({ ...batch, quizzes: batch.quizzes.filter((quiz) => quiz.participation === participation) }))
      .filter((batch) => batch.quizzes.length);
    return (
      <section className="space-y-3" aria-label={title}>
        <div><h3 className="text-lg font-semibold text-stone-900 sm:text-xl">{title}</h3>
          <p className="mt-1 text-sm text-stone-500">Assigned quizzes in your batches.</p></div>
        {!batches.length && <p className="rounded-xl border border-[#eadfca] bg-white p-5 text-sm text-stone-500">{empty}</p>}
        {batches.map((batch) => (
          <article key={batch.id} className="overflow-hidden rounded-xl border border-[#eadfca] bg-white shadow-sm">
            <h4 className="border-b border-[#f0e8db] bg-[#fffdfa] px-4 py-3 font-semibold text-stone-800 sm:px-5">{batch.title}</h4>
            <div className="divide-y divide-[#f0e8db]">
              {batch.quizzes.map((quiz) => (
                <div key={quiz.id} className="flex flex-col gap-3 px-4 py-4 transition hover:bg-amber-50/40 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                  <div className="min-w-0"><p className="break-words font-medium text-stone-900">{quiz.title}</p>
                    <p className="mt-1 text-xs text-stone-500">{quiz.kind === "monthly" ? "Monthly test" : "Practice quiz"}{quiz.status !== "running" ? " · Closed" : ""}</p></div>
                  {quiz.status === "running" ? <QuizLink quiz={quiz} report={report} label={participation === "in-progress" ? "Open quiz" : "Participate now"} />
                    : <span className="text-sm text-stone-500">Not open</span>}
                </div>
              ))}
            </div>
          </article>
        ))}
      </section>
    );
  }

  return (
    <main className="flex-1 bg-[#fffaf0] px-4 py-8 sm:py-12">
      <div className="mx-auto max-w-4xl space-y-6 sm:space-y-8">
        {!report ? (
          <section className="mx-auto max-w-lg rounded-xm border border-[#eadfca] bg-white p-6 shadow-sm sm:p-8">
            <h1 className="text-2xl font-semibold text-stone-900">Student results</h1>{searchForm}
          </section>
        ) : (
          <>
            <section className="rounded-2xl border border-[#eadfca] bg-white p-4 shadow-sm sm:p-6" aria-label="Student information">
              <div className="flex items-center gap-3 sm:gap-4">
                <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-800 sm:h-14 sm:w-14"><UserRound className="h-6 w-6" /></div>
                <div className="min-w-0 flex-1">
                  <h1 className="break-words text-lg font-bold text-stone-900 sm:text-2xl">{report.name}</h1>
                  <p className="mt-1 flex items-center gap-1.5 text-sm text-stone-500"><Phone className="h-3.5 w-3.5" />{report.mobile}</p></div>
                <button type="button" aria-haspopup="dialog" aria-expanded={searchOpen}
                  onClick={() => { setError(""); setMobile(""); setSearchOpen(true); }}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-2 text-xs font-semibold text-amber-900 transition hover:bg-amber-100 sm:px-3 sm:text-sm">
                  <Search className="h-4 w-4" />Search Again
                </button>
              </div>
              {!searchOpen && seconds > 0 && <p role="status" className="mt-3 text-sm text-amber-800">Try again in {seconds} seconds.</p>}
            </section>
            <section className="space-y-3" aria-label="Quiz summary">
              <div><h2 className="text-lg font-semibold text-stone-900 sm:text-xl">Quiz summary</h2><p className="mt-1 text-sm text-stone-500">Current quizzes assigned to your batches.</p></div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {summary.map(({ label, value, icon: Icon, color }) => <div key={label} className="rounded-xl border border-[#eadfca] bg-white p-4 shadow-sm">
                  <span className={`inline-grid h-9 w-9 place-items-center rounded-lg ${color}`}><Icon className="h-4 w-4" /></span>
                  <p className="mt-3 text-2xl font-bold text-stone-900">{value}</p><p className="mt-1 text-xs font-medium text-stone-500">{label}</p>
                </div>)}
              </div>
            </section>
            <section className="space-y-3" aria-label="Completed results">
              <div><h2 className="text-lg font-semibold text-stone-900 sm:text-xl">Completed results</h2><p className="mt-1 text-sm text-stone-500">Your completed attempts, most recent first.</p></div>
              {!report.results.length && <p className="rounded-xl border border-[#eadfca] bg-white p-5 text-sm text-stone-500">No completed results yet.</p>}
              {report.results.map((result) => {
                const quiz = report.batches.find((batch) => batch.id === result.batchId)?.quizzes.find((item) => item.id === result.examId);
                return <article key={result.id} className="rounded-xl border border-[#eadfca] bg-white p-4 shadow-sm transition hover:border-amber-300 sm:p-5">
                  <div className="flex items-start justify-between gap-3"><div className="min-w-0"><h3 className="break-words font-semibold text-stone-900">{result.examTitle}</h3>
                    <p className="mt-1 text-sm text-stone-600">{result.kind === "monthly" ? "Monthly test" : "Practice quiz"} · {result.batchTitle ?? "Batch not recorded"}</p>
                    <p className="mt-1 text-xs text-stone-500">Attempt {result.attemptNumber} · {mcqDate(result.submittedAt)} · {mcqDuration(result.totalTimeMs)}</p></div>
                    <p className="shrink-0 rounded-lg bg-amber-50 px-2.5 py-1.5 text-sm font-bold text-amber-900">{result.score} / {result.totalMarks}</p></div>
                  <div className="mt-4 flex flex-wrap gap-2"><button type="button" className="secondary-button" disabled={seconds > 0} onClick={() => void viewResult(result)}><Eye className="h-4 w-4" /> View</button>
                    {quiz?.status === "running" && <QuizLink quiz={quiz} report={report} label="Participate again" />}</div>
                </article>;
              })}
            </section>
            {progressCount > 0 && batchQuizzes("in-progress", "In progress", "")}
            {batchQuizzes("not-started", "Not attended", assigned.length ? "No unattempted quizzes." : "No quizzes are currently assigned to your recorded batches.")}
          </>
        )}
      </div>
      <Dialog.Root open={searchOpen} onOpenChange={(open) => { setSearchOpen(open); if (!open) setError(""); }}>
        <Dialog.Portal>
          <Dialog.Backdrop className="fixed inset-0 z-[70] bg-stone-950/50 backdrop-blur-sm" />
          <Dialog.Popup className="fixed left-1/2 top-1/2 z-[80] max-h-[calc(100vh-2rem)] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-[#eadfca] bg-white p-5 shadow-2xl outline-none sm:p-7">
            <div className="flex items-start justify-between gap-4">
              <div><Dialog.Title className="text-xl font-semibold text-stone-900">Search again</Dialog.Title>
                <Dialog.Description className="mt-1 text-sm text-stone-500">Enter an 11-digit mobile number to find student results.</Dialog.Description></div>
              <Dialog.Close aria-label="Close search" className="shrink-0 rounded-lg p-2 text-stone-500 transition hover:bg-stone-100 hover:text-stone-900"><X className="h-5 w-5" /></Dialog.Close>
            </div>
            {searchForm}
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
      <Dialog.Root open={!!selected} onOpenChange={(open) => { if (!open) { detailRequest.current++; setDetailLoading(false); setSelected(null); } }}>
        <Dialog.Portal>
          <Dialog.Backdrop className="fixed inset-0 z-[70] bg-stone-950/50" />
          <Dialog.Popup className="fixed left-1/2 top-1/2 z-[80] max-h-[calc(100vh-2rem)] w-[calc(100%-2rem)] max-w-3xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xm bg-white p-6 shadow-2xl outline-none">
            <div className="mb-4 flex items-center justify-between gap-4"><Dialog.Title className="text-lg font-semibold">Result details</Dialog.Title>
              <Dialog.Close aria-label="Close result" className="rounded p-2 hover:bg-stone-100"><X className="h-5 w-5" /></Dialog.Close></div>
            {detailLoading && <p role="status" className="text-sm text-stone-600">Loading result...</p>}
            {detailError && <p role="alert" className="text-sm text-red-700">{detailError}</p>}
            {detail && <McqResultView result={detail} detail={detail} />}
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
      {(loading || detailLoading) && <div className="relative z-[100]"><LoadingState overlay label={loading ? "Searching results" : "Loading result"} /></div>}
    </main>
  );
}

function QuizLink({ quiz, report, label }: {
  quiz: McqPublicStudentBatch["quizzes"][number];
  report: PublicReport;
  label: string;
}) {
  return <a href={quiz.url} className="secondary-button w-fit max-w-full whitespace-normal break-words" onClick={() => {
    try { sessionStorage.setItem("mcq-result-prefill", JSON.stringify({ path: quiz.url, name: report.name, mobile: report.mobile })); } catch { /* Registration remains available without prefill. */ }
  }}>{label}</a>;
}
