/*
|-----------------------------------------
| setting up practice quizzes inside batches
|-----------------------------------------
*/

"use client";

import { Copy, ExternalLink, Pencil, Trash2, UsersRound } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { useConfirmDelete } from "@/components/confirm-delete-provider";
import { toast } from "@/components/ui/global-toast";
import { LoadingState } from "@/components/ui/loading-state";
import {
  UNASSIGNED_MCQ_BATCH,
  type McqBatchOption,
  type McqExamStatus,
  type McqExamSummary,
} from "@/lib/dashboard/mcq-exams";
import { mcqSharePath } from "@/lib/dashboard/mcq-short-link";
import {
  useAssignMcqExamMutation,
  useDeleteMcqExamMutation,
  useGetMcqExamsQuery,
} from "@/redux/features/dashboard/mcq-exams/mcqExamsSlice";

import { McqError, McqPagination, mcqApiError } from "./mcq-ui";

const tones: Record<McqExamStatus, string> = {
  draft: "bg-amber-100 text-amber-900",
  running: "bg-emerald-100 text-emerald-800",
  closed: "bg-stone-100 text-stone-700",
};

export default function McqQuizList({
  batchId,
  batches,
  canUpdate,
  canDelete,
  onEdit,
  onResults,
  targetBatchId,
}: {
  batchId: string;
  batches: McqBatchOption[];
  canUpdate: boolean;
  canDelete: boolean;
  onEdit: (id: string) => void;
  onResults: (batchId: string, quizId?: string) => void;
  targetBatchId?: string;
}) {
  const [page, setPage] = useState(1);
  const confirmDelete = useConfirmDelete();
  const [remove, removeState] = useDeleteMcqExamMutation();
  const [assign, assignState] = useAssignMcqExamMutation();
  const list = useGetMcqExamsQuery({ page, batchId });
  const items = list.currentData?.items ?? [];
  const batchCode = batches.find((batch) => batch.id === batchId)?.shortCode;

  async function copyLink(item: McqExamSummary) {
    try {
      await navigator.clipboard.writeText(
        new URL(mcqSharePath(item.slug, item.batchLinkNumbers?.[batchId]?.toString(36).toUpperCase().padStart(3, "0") ?? item.shortCode, batchCode, item.shareAlias), window.location.origin).href,
      );
      toast.success("Public examination link copied.");
    } catch {
      toast.error("Could not copy the link. Open the public exam and copy its address.");
    }
  }
  async function move(item: McqExamSummary, nextBatchId: string | null) {
    if (!targetBatchId && item.batchId !== nextBatchId && (item.batchIds?.length || item.batchId)) {
      if (!(await confirmDelete(
        `Move "${item.title}"? This removes it from its current batches and their links will stop working. Existing results will remain.`,
        { confirmLabel: "Move" },
      ))) return;
    }
    try {
      await assign({ id: item.id, batchId: nextBatchId }).unwrap();
      if (items.length === 1 && page > 1) setPage(page - 1);
      toast.success(nextBatchId ? "Practice quiz added to batch." : "Practice quiz moved to unassigned.");
    } catch (error) {
      toast.error(mcqApiError(error));
    }
  }
  async function destroy(item: McqExamSummary) {
    if (
      !(await confirmDelete(
        `Delete "${item.title}"? This permanently removes the examination, all student registrations, active attempts, saved answers, timings, and results for this exam. This cannot be undone.`,
      ))
    )
      return;
    try {
      await remove(item.id).unwrap();
      if (items.length === 1 && page > 1) setPage(page - 1);
      toast.success("Practice quiz and its student data deleted.");
    } catch (error) {
      toast.error(mcqApiError(error));
    }
  }
  return (
    <div className="space-y-3">
      {list.error && <McqError error={list.error} retry={() => void list.refetch()} />}
      {!list.isFetching && !list.error && !items.length && (
        <p className="rounded-sm border border-dashed border-[#d9c9aa] bg-white p-4 text-sm text-stone-600">
          {targetBatchId ? "No unassigned practice quizzes." : "No practice quizzes yet."}
        </p>
      )}
      {items.map((item) => (
        <article
          aria-label={`Practice quiz ${item.title}`}
          className="rounded-sm border border-[#eadfca] bg-white p-4"
          key={item.id}
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h4 className="break-words font-semibold">{item.title}</h4>
                <span className={`rounded-sm px-2 py-1 text-xs font-medium capitalize ${tones[item.status]}`}>
                  {item.status}
                </span>
              </div>
              <p className="mt-1 text-sm text-stone-600">
                {item.questionCount} questions · {item.totalMarks} marks · {item.maxAttempts} attempts per student
              </p>
            </div>
            {targetBatchId ? (
              <button
                className="secondary-button"
                disabled={assignState.isLoading}
                onClick={() => void move(item, targetBatchId)}
                type="button"
              >
                Add to batch
              </button>
            ) : (
              <div className="flex flex-wrap gap-2">
                {canUpdate && (
                  <button className="secondary-button" onClick={() => onEdit(item.id)} type="button">
                    <Pencil className="h-4 w-4" /> Edit
                  </button>
                )}
                <button className="secondary-button" onClick={() => void copyLink(item)} type="button">
                  <Copy className="h-4 w-4" /> Copy link
                </button>
                <Link
                  aria-label={`Open public examination: ${item.title}`}
                  className="secondary-button"
                  href={mcqSharePath(item.slug, item.batchLinkNumbers?.[batchId]?.toString(36).toUpperCase().padStart(3, "0") ?? item.shortCode, batchCode, item.shareAlias)}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  <ExternalLink className="h-4 w-4" /> Open exam
                </Link>
                {canDelete && (
                  <button
                    aria-label={`Delete examination: ${item.title}`}
                    className="secondary-button border-red-200 text-red-700 hover:bg-red-50"
                    disabled={removeState.isLoading}
                    onClick={() => void destroy(item)}
                    type="button"
                  >
                    <Trash2 className="h-4 w-4" /> Delete
                  </button>
                )}
              </div>
            )}
          </div>
          {!targetBatchId && (
            <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-[#eadfca] pt-3 text-sm">
              <span>
                <strong>{item.participants}</strong> students participated
              </span>
              <span>
                <strong>{item.completedAttempts}</strong> completed attempts
              </span>
              {canUpdate && (
                <label className="flex flex-wrap items-center gap-2 text-stone-600">
                  Move to
                  <select
                    aria-label={`Move ${item.title} to batch`}
                    className="input w-auto"
                    disabled={assignState.isLoading}
                    onChange={(event) => void move(item, event.target.value || null)}
                    value={item.batchId ?? ""}
                  >
                    <option value="">Unassigned</option>
                    {batches.map((batch) => (
                      <option key={batch.id} value={batch.id}>
                        {batch.title}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <button
                aria-label={`Results for ${item.title}`}
                className="secondary-button ml-auto"
                onClick={() => onResults(batchId || UNASSIGNED_MCQ_BATCH, item.id)}
                type="button"
              >
                <UsersRound className="h-4 w-4" /> Results
              </button>
            </div>
          )}
        </article>
      ))}
      <McqPagination onChange={setPage} page={page} pageSize={25} total={list.currentData?.total ?? 0} />
      {list.isFetching && !list.currentData && (
        <LoadingState
          label={
            removeState.isLoading
              ? "Deleting practice quiz"
              : assignState.isLoading
                ? "Updating batch"
                : "Loading practice quizzes"
          }
          overlay
        />
      )}
    </div>
  );
}
