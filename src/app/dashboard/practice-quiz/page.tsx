/*
|-----------------------------------------
| setting up page.tsx for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
| @copyright: Toufiquer, 9 December, 2026
|-----------------------------------------
*/

"use client";

import { ArrowLeft, Plus } from "lucide-react";
import Link from "next/link";
import { useRef, useState, type KeyboardEvent } from "react";

import { McqError } from "@/components/mcq/mcq-ui";
import McqBatchDialog from "@/components/mcq/McqBatchDialog";
import McqDashboardSummary from "@/components/mcq/McqDashboardSummary";
import McqExamEditor from "@/components/mcq/McqExamEditor";
import McqLibrary from "@/components/mcq/McqLibrary";
import McqPdfImportDialog from "@/components/mcq/McqPdfImportDialog";
import McqResults from "@/components/mcq/McqResults";
import McqStudents from "@/components/mcq/McqStudents";
import { LoadingState } from "@/components/ui/loading-state";
import type { McqBatchOption, McqExam, McqExamInput, McqExamKind, McqQuestion } from "@/lib/dashboard/mcq-exams";
import { useDashboardPermissions } from "@/lib/dashboard/use-dashboard-permissions";
import { useGetMcqExamQuery } from "@/redux/features/dashboard/mcq-exams/mcqExamsSlice";

const sections = [
  { id: "summary", label: "Summary" },
  { id: "batch", label: "Batch" },
  { id: "practice", label: "Practice Quiz" },
  { id: "monthly", label: "Monthly Test" },
  { id: "results", label: "Result" },
  { id: "students", label: "Students" },
] as const;
type Tab = (typeof sections)[number]["id"];

export default function McqExaminationsPage() {
  const permissions = useDashboardPermissions("/dashboard/practice-quiz");
  const [tab, setTab] = useState<Tab>("summary");
  const [editing, setEditing] = useState<{ id: string; kind: McqExamKind; view?: boolean; draft?: McqExamInput; original?: McqExam } | null>(null);
  const [failedSaves, setFailedSaves] = useState<{ key: string; input: McqExamInput; exam?: McqExam }[]>([]);
  const [failedBatches, setFailedBatches] = useState<{ key: string; title: string; batch?: McqBatchOption }[]>([]);
  const [showPdfImport, setShowPdfImport] = useState(false);
  const [importedQuestions, setImportedQuestions] = useState<McqQuestion[]>([]);
  const [batchEditing, setBatchEditing] = useState<McqBatchOption | "new" | null>(null);
  const [batchDraft, setBatchDraft] = useState<string | undefined>();
  const [resultBatch, setResultBatch] = useState("");
  const [resultQuiz, setResultQuiz] = useState("");
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const exam = useGetMcqExamQuery(editing?.id ?? "", { skip: !editing || editing.id === "new" });
  function switchTab(next: Tab) {
    setTab(next);
    if (next === "results") {
      setResultBatch("");
      setResultQuiz("");
    }
  }
  function onTabKey(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const next =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? sections.length - 1
          : (index + (event.key === "ArrowRight" ? 1 : -1) + sections.length) % sections.length;
    switchTab(sections[next].id);
    tabs.current[next]?.focus();
  }
  const results = (batchId: string, quizId?: string) => {
    setResultBatch(batchId);
    setResultQuiz(quizId ?? "");
    setTab("results");
  };
  if (permissions.isSessionPending || (permissions.isLoading && !permissions.data))
    return <LoadingState label="Loading practice quiz" />;
  return (
    <main className="mcq-dashboard min-h-[calc(100vh-65px)] flex-1 bg-[#fffaf0] px-4 py-6 sm:px-6 lg:px-10">
      <section className="mx-auto max-w-[1500px] rounded-xm border border-[#eadfca] bg-white p-4 shadow-[0_16px_40px_-30px_rgba(120,53,15,.35)] sm:p-7">
        <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <Link href="/dashboard/practice-quiz/summary" className="mb-2 inline-flex text-sm font-semibold text-amber-800 hover:text-amber-950 hover:underline">Open the new Practice Quiz pages</Link>
            <h1 className="text-2xl font-semibold tracking-tight text-stone-900 sm:text-3xl">Practice Quiz</h1>
          </div>
          {!editing &&
            permissions.can("read") &&
            permissions.can("create") &&
            (tab === "batch" ? (
              <button className="primary-button" onClick={() => setBatchEditing("new")} type="button">
                <Plus className="h-4 w-4" /> New batch
              </button>
            ) : tab === "practice" || tab === "monthly" ? (
              <button
                className="primary-button"
                onClick={() => {
                  setImportedQuestions([]);
                  if (tab === "practice") setShowPdfImport(true);
                  else setEditing({ id: "new", kind: tab });
                }}
                type="button"
              >
                <Plus className="h-4 w-4" /> New {tab === "practice" ? "practice quiz" : "monthly test"}
              </button>
            ) : null)}
        </header>
        {!editing && failedSaves.map((failed) => (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-sm bg-red-50 p-3 text-sm text-red-800" key={failed.key} role="alert">
            <span>Could not save “{failed.input.title}”. Your changes are available to restore.</span>
            <button className="secondary-button" onClick={() => {
              setEditing({ id: failed.exam?.id ?? "new", kind: failed.input.kind ?? "practice", draft: failed.input, original: failed.exam });
              setFailedSaves((items) => items.filter((item) => item.key !== failed.key));
            }} type="button">Restore changes</button>
          </div>
        ))}
        {!editing && failedBatches.map((failed) => (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-sm bg-red-50 p-3 text-sm text-red-800" key={failed.key} role="alert">
            <span>Could not save batch “{failed.title}”. Your changes are available to restore.</span>
            <button className="secondary-button" onClick={() => {
              setBatchDraft(failed.title);
              setBatchEditing(failed.batch ?? "new");
              setFailedBatches((items) => items.filter((item) => item.key !== failed.key));
            }} type="button">Restore changes</button>
          </div>
        ))}
        {!permissions.can("read") ? (
          <p className="text-sm text-stone-600">Read permission for Courses is required to view batches and results.</p>
        ) : editing ? (
          <>
            {editing.id !== "new" && exam.isFetching && !exam.currentData && !editing.original && (
              <LoadingState label="Loading assessment" overlay />
            )}
            {exam.error && !editing.original && <McqError error={exam.error} retry={() => void exam.refetch()} />}
            {editing.view && exam.currentData ? (
              <div className="space-y-5">
                <button className="secondary-button" onClick={() => setEditing(null)} type="button">
                  <ArrowLeft className="h-4 w-4" /> Back
                </button>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-amber-700">
                    {editing.kind === "monthly" ? "Monthly test" : "Practice quiz"}
                  </p>
                  <h2 className="mt-1 text-xl font-semibold">{exam.currentData.title}</h2>
                  <p className="mt-2 text-sm text-stone-500">
                    {exam.currentData.questions.length} questions · {exam.currentData.status} ·{" "}
                    {exam.currentData.maxAttempts} attempts
                  </p>
                </div>
                {exam.currentData.questions.map((q, i) => (
                  <article key={q.id} className="rounded-xm border border-[#eadfca] bg-[#fffdfa] p-4">
                    <p className="font-semibold">
                      {i + 1}. {q.question}
                    </p>
                    <ul className="mt-3 space-y-1 text-sm text-stone-600">
                      {q.options.map((option, index) => (
                        <li
                          key={index}
                          className={index === q.correctOptionIndex ? "font-semibold text-emerald-700" : ""}
                        >
                          {String.fromCharCode(65 + index)}. {option}
                          {index === q.correctOptionIndex ? " ✓" : ""}
                        </li>
                      ))}
                    </ul>
                    <p className="mt-3 text-xs text-stone-500">{q.marks} marks</p>
                  </article>
                ))}
              </div>
            ) : (editing.id === "new" || exam.currentData || editing.original) && !editing.view ? (
              <McqExamEditor
                exam={editing.id === "new" ? undefined : (exam.currentData ?? editing.original)}
                kind={editing.kind}
                initialInput={editing.draft}
                initialQuestions={editing.id === "new" && editing.kind === "practice" ? importedQuestions : undefined}
                key={editing.id}
                onClose={() => setEditing(null)}
                onSaveError={(input, original) => setFailedSaves((items) => [...items, { key: crypto.randomUUID(), input, exam: original }])}
              />
            ) : (
              <button className="secondary-button" onClick={() => setEditing(null)} type="button">
                Back
              </button>
            )}
          </>
        ) : (
          <>
            <div
              aria-label="Practice quiz sections"
              className="mb-6 flex gap-1 overflow-x-auto border-b border-[#eadfca]"
              role="tablist"
            >
              {sections.map((item, index) => (
                <button
                  key={item.id}
                  id={`mcq-${item.id}-tab`}
                  aria-controls={`mcq-${item.id}-panel`}
                  aria-selected={tab === item.id}
                  role="tab"
                  tabIndex={tab === item.id ? 0 : -1}
                  ref={(node) => {
                    tabs.current[index] = node;
                  }}
                  onClick={() => switchTab(item.id)}
                  onKeyDown={(event) => onTabKey(event, index)}
                  type="button"
                  className={`whitespace-nowrap border-b-2 px-4 py-3 text-sm font-semibold transition ${tab === item.id ? "border-amber-700 text-amber-900" : "border-transparent text-stone-500 hover:text-amber-800"}`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div id={`mcq-${tab}-panel`} aria-labelledby={`mcq-${tab}-tab`} role="tabpanel" tabIndex={0}>
              {(tab === "summary" || tab === "batch") && (
                <McqDashboardSummary
                  manage={tab === "batch"}
                  canUpdate={permissions.can("update")}
                  canCreate={permissions.can("create")}
                  onEditBatch={setBatchEditing}
                  onNewQuiz={(kind) => {
                    setImportedQuestions([]);
                    setEditing({ id: "new", kind });
                  }}
                  onResults={results}
                />
              )}
              {(tab === "practice" || tab === "monthly") && (
                <div className="space-y-4">
                  <div>
                    <h2 className="text-lg font-semibold text-stone-900">
                      {tab === "practice" ? "Practice quizzes" : "Monthly tests"}
                    </h2>
                  </div>
                  <McqLibrary
                    key={tab}
                    kind={tab}
                    canUpdate={permissions.can("update")}
                    canDelete={permissions.can("delete")}
                    onEdit={(id) => setEditing({ id, kind: tab })}
                    onView={(id) => setEditing({ id, kind: tab, view: true })}
                  />
                </div>
              )}
              {tab === "students" && <McqStudents />}
              {tab === "results" && (
                <McqResults
                  canDelete={permissions.can("delete")}
                  initialBatch={resultBatch}
                  initialQuiz={resultQuiz}
                  key={`${resultBatch}:${resultQuiz}`}
                />
              )}
            </div>
          </>
        )}
        {batchEditing && (
          <McqBatchDialog
            batch={batchEditing === "new" ? undefined : batchEditing}
            initialTitle={batchDraft}
            onClose={() => { setBatchEditing(null); setBatchDraft(undefined); }}
            onSaveError={(title, batch) => setFailedBatches((items) => [...items, { key: crypto.randomUUID(), title, batch }])}
          />
        )}
        {showPdfImport && (
          <McqPdfImportDialog
            onClose={() => setShowPdfImport(false)}
            onStart={(questions) => {
              setImportedQuestions(questions);
              setShowPdfImport(false);
              setEditing({ id: "new", kind: "practice" });
            }}
          />
        )}
      </section>
    </main>
  );
}
