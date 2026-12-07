/*
|-----------------------------------------
| setting up the Practice Quiz batch and result dashboard
|-----------------------------------------
*/
"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { useRef, useState, type KeyboardEvent } from "react";

import { McqError } from "@/components/mcq/mcq-ui";
import McqBatchDialog from "@/components/mcq/McqBatchDialog";
import McqDashboardSummary from "@/components/mcq/McqDashboardSummary";
import McqExamEditor from "@/components/mcq/McqExamEditor";
import McqResults from "@/components/mcq/McqResults";
import { LoadingState } from "@/components/ui/loading-state";
import type { McqBatchOption } from "@/lib/dashboard/mcq-exams";
import { useDashboardPermissions } from "@/lib/dashboard/use-dashboard-permissions";
import { useGetMcqExamQuery } from "@/redux/features/dashboard/mcq-exams/mcqExamsSlice";

type Tab = "summary" | "results";

export default function McqExaminationsPage() {
  const permissions = useDashboardPermissions("/dashboard/practice-quiz");
  const [tab, setTab] = useState<Tab>("summary");
  const [editing, setEditing] = useState<{ id: string; batchId?: string } | null>(null);
  const [batchEditing, setBatchEditing] = useState<McqBatchOption | "new" | null>(null);
  const [resultBatch, setResultBatch] = useState("");
  const [resultQuiz, setResultQuiz] = useState("");
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const exam = useGetMcqExamQuery(editing?.id ?? "", { skip: !editing || editing.id === "new" });
  const canRead = permissions.can("read");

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
    const next = event.key === "Home" ? 0 : event.key === "End" ? 1 : index === 0 ? 1 : 0;
    switchTab(next === 0 ? "summary" : "results");
    tabs.current[next]?.focus();
  }

  if (permissions.isSessionPending || (permissions.isLoading && !permissions.data))
    return <LoadingState label="Loading practice quiz" />;

  return (
    <main className="min-h-[calc(100vh-65px)] flex-1 bg-[#fffaf0] px-4 py-6 sm:px-6 lg:px-10">
      <section className="mx-auto max-w-6xl rounded-sm border border-[#eadfca] bg-white p-4 shadow-[0_16px_40px_-30px_rgba(120,53,15,.35)] sm:p-6">
        <header className="mb-5 flex flex-wrap items-start justify-between gap-3">
          <div>
            <Link className="text-xs text-amber-800 hover:underline" href="/dashboard">
              Dashboard
            </Link>
            <h1 className="mt-1 text-xl font-semibold text-stone-900">Practice Quiz</h1>
            <p className="mt-1 text-sm text-stone-600">Manage batches and view student results.</p>
          </div>
          {!editing && tab === "summary" && canRead && permissions.can("create") && (
            <button className="primary-button" onClick={() => setBatchEditing("new")} type="button">
              <Plus className="h-4 w-4" /> New batch
            </button>
          )}
        </header>
        {!canRead ? (
          <p className="text-sm text-stone-600">Read permission for Courses is required to view batches and results.</p>
        ) : editing ? (
          <>
            {editing.id !== "new" && exam.isFetching && !exam.currentData && (
              <LoadingState label="Loading practice quiz" overlay />
            )}
            {exam.error && editing.id !== "new" && <McqError error={exam.error} retry={() => void exam.refetch()} />}
            {(editing.id === "new" || (!exam.isFetching && exam.currentData)) && (
              <McqExamEditor
                exam={editing.id === "new" ? undefined : exam.currentData}
                initialBatchId={editing.batchId}
                key={editing.id}
                onClose={() => setEditing(null)}
              />
            )}
            {editing.id !== "new" && !exam.currentData && (
              <button className="secondary-button" onClick={() => setEditing(null)} type="button">
                Back
              </button>
            )}
          </>
        ) : (
          <>
            <div
              aria-label="Practice quiz sections"
              className="mb-5 flex gap-2 border-b border-[#eadfca]"
              role="tablist"
            >
              {(["summary", "results"] as const).map((item, index) => (
                <button
                  aria-controls={`mcq-${item}-panel`}
                  aria-selected={tab === item}
                  className={`border-b-2 px-4 py-2 text-sm font-semibold ${tab === item ? "border-amber-700 text-amber-900" : "border-transparent text-stone-600 hover:text-amber-800"}`}
                  id={`mcq-${item}-tab`}
                  key={item}
                  onClick={() => switchTab(item)}
                  onKeyDown={(event) => onTabKey(event, index)}
                  ref={(node) => {
                    tabs.current[index] = node;
                  }}
                  role="tab"
                  tabIndex={tab === item ? 0 : -1}
                  type="button"
                >
                  {item === "summary" ? "Summary" : "Results"}
                </button>
              ))}
            </div>
            <div
              aria-labelledby="mcq-summary-tab"
              hidden={tab !== "summary"}
              id="mcq-summary-panel"
              role="tabpanel"
              tabIndex={0}
            >
              {tab === "summary" && (
                <McqDashboardSummary
                  canCreate={permissions.can("create")}
                  canDelete={permissions.can("delete")}
                  canUpdate={permissions.can("update")}
                  onEdit={(id) => setEditing({ id })}
                  onNewQuiz={(batchId) => setEditing({ id: "new", batchId })}
                  onEditBatch={setBatchEditing}
                  onResults={(batchId, quizId) => {
                    setResultBatch(batchId);
                    setResultQuiz(quizId ?? "");
                    setTab("results");
                  }}
                />
              )}
            </div>
            <div
              aria-labelledby="mcq-results-tab"
              hidden={tab !== "results"}
              id="mcq-results-panel"
              role="tabpanel"
              tabIndex={0}
            >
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
            onClose={() => setBatchEditing(null)}
          />
        )}
      </section>
    </main>
  );
}
