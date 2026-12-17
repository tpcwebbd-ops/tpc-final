/*
|-----------------------------------------
| setting up page.tsx for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
| @copyright: Toufiquer, 9 December, 2026
|-----------------------------------------
*/

"use client";

import { BookOpen, CalendarDays, ChartColumn, ClipboardCheck, Layers, NotebookPen, UsersRound } from "lucide-react";

import DashboardSectionGrid from "@/components/dashboard-ui/DashboardSectionGrid";
import { LoadingState } from "@/components/ui/loading-state";
import { isMcqExamKind, MCQ_TYPES, mcqSections } from "@/lib/dashboard/mcq-exams";
import { useDashboardPermissions } from "@/lib/dashboard/use-dashboard-permissions";

const icons = {
  summary: ChartColumn,
  batch: Layers,
  practice: BookOpen,
  monthly: CalendarDays,
  workbook: NotebookPen,
  results: ClipboardCheck,
  students: UsersRound,
};

const sections = mcqSections.map(({ id, label }) => {
  const Icon = icons[id];
  const path = isMcqExamKind(id) ? MCQ_TYPES[id].path : id;
  return {
    id,
    name: label,
    url: `/dashboard/practice-quiz/${path}`,
    icon: <Icon className="h-5 w-5" />,
  };
});

export default function McqExaminationsPage() {
  const permissions = useDashboardPermissions("/dashboard/practice-quiz");
  if (permissions.isSessionPending || (permissions.isLoading && !permissions.data))
    return <LoadingState label="Loading practice quiz" />;

  return (
    <main className="min-h-[calc(100vh-65px)] flex-1 overflow-hidden bg-[#fffaf0] px-4 py-6 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl">
        {permissions.can("read") ? (
          <nav aria-labelledby="practice-quiz-heading">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[.16em] text-amber-800">Navigation</p>
                <h1 className="mt-1 text-xl font-semibold text-stone-900" id="practice-quiz-heading">
                  Practice Quiz
                </h1>
                <p className="mt-1 text-sm text-stone-600">
                  Manage batches and assessments, review results, and track student progress.
                </p>
              </div>
              <span className="rounded-sm bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-900">
                {sections.length} sections
              </span>
            </div>
            <DashboardSectionGrid items={sections} />
          </nav>
        ) : (
          <p className="text-sm text-stone-600">
            Read permission for Practice Quiz is required to view these sections.
          </p>
        )}
      </div>
    </main>
  );
}
