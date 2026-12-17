/*
|-----------------------------------------
| setting up page.tsx for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
| @copyright: Toufiquer, 9 December, 2026
|-----------------------------------------
*/

"use client";

import { ArrowLeft, Plus } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import { McqError } from "@/components/mcq/mcq-ui";
import McqBatchDialog from "@/components/mcq/McqBatchDialog";
import McqDashboardSummary from "@/components/mcq/McqDashboardSummary";
import McqExamEditor from "@/components/mcq/McqExamEditor";
import McqLibrary from "@/components/mcq/McqLibrary";
import McqPdfImportDialog from "@/components/mcq/McqPdfImportDialog";
import McqResults from "@/components/mcq/McqResults";
import McqStudents from "@/components/mcq/McqStudents";
import { LoadingState } from "@/components/ui/loading-state";
import { MCQ_TYPES, isMcqExamKind, mcqDashboardPaths, type mcqSections } from "@/lib/dashboard/mcq-exams";
import type { McqBatchOption, McqExam, McqExamInput, McqExamKind, McqQuestion } from "@/lib/dashboard/mcq-exams";
import { useDashboardPermissions } from "@/lib/dashboard/use-dashboard-permissions";
import { useGetMcqExamQuery } from "@/redux/features/dashboard/mcq-exams/mcqExamsSlice";

type Tab = (typeof mcqSections)[number]["id"];

export default function McqSubpage({ tab }: { tab: Tab }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const permissions = useDashboardPermissions(mcqDashboardPaths.home);
  const [editing, setEditing] = useState<{ id: string; kind: McqExamKind; view?: boolean; draft?: McqExamInput; original?: McqExam } | null>(null);
  const [failedSaves, setFailedSaves] = useState<{ key: string; input: McqExamInput; exam?: McqExam }[]>([]);
  const [failedBatches, setFailedBatches] = useState<{ key: string; title: string; batch?: McqBatchOption }[]>([]);
  const [importKind, setImportKind] = useState<McqExamKind | null>(null);
  const [importedQuestions, setImportedQuestions] = useState<McqQuestion[]>([]);
  const [batchEditing, setBatchEditing] = useState<McqBatchOption | "new" | null>(null);
  const [batchDraft, setBatchDraft] = useState<string | undefined>();
  const resultBatch = searchParams.get("batch") ?? "";
  const resultQuiz = searchParams.get("quiz") ?? "";
  const exam = useGetMcqExamQuery(editing?.id ?? "", { skip: !editing || editing.id === "new" });
  const results = (batchId: string, quizId?: string) => {
    const params = new URLSearchParams({ batch: batchId });
    if (quizId) params.set("quiz", quizId);
    router.push(`${mcqDashboardPaths.results}?${params}`);
  };
  if (permissions.isSessionPending || (permissions.isLoading && !permissions.data))
    return <LoadingState label="Loading quiz dashboard" />;
  return (
    <main className="mcq-dashboard min-h-[calc(100vh-65px)] flex-1 bg-[#fffaf0] px-4 py-6 sm:px-6 lg:px-10">
      <section className="mx-auto max-w-[1500px] rounded-xm border border-[#eadfca] bg-white p-4 shadow-[0_16px_40px_-30px_rgba(120,53,15,.35)] sm:p-7">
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
          <p className="text-sm text-stone-600">Read permission for Quiz is required to view this section.</p>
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
                    {MCQ_TYPES[editing.kind].label}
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
                initialQuestions={editing.id === "new" ? importedQuestions : undefined}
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
            {tab === "batch" && permissions.can("create") && (
              <div className="mb-4 flex justify-end">
                <button className="primary-button" onClick={() => setBatchEditing("new")} type="button">
                  <Plus className="h-4 w-4" /> New batch
                </button>
              </div>
            )}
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
            {isMcqExamKind(tab) && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-lg font-semibold text-stone-900">{MCQ_TYPES[tab].plural}</h2>
                  {permissions.can("create") && (
                    <button
                      className="primary-button"
                      onClick={() => {
                        setImportedQuestions([]);
                        if (tab !== "monthly") setImportKind(tab);
                        else setEditing({ id: "new", kind: tab });
                      }}
                      type="button"
                    >
                      <Plus className="h-4 w-4" /> New {MCQ_TYPES[tab].action}
                    </button>
                  )}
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
        {importKind && (
          <McqPdfImportDialog
            kind={importKind}
            onClose={() => setImportKind(null)}
            onStart={(questions) => {
              setImportedQuestions(questions);
              setImportKind(null);
              setEditing({ id: "new", kind: importKind });
            }}
          />
        )}
      </section>
    </main>
  );
}
