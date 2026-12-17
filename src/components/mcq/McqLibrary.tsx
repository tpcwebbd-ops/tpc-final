/*
|-----------------------------------------
| setting up McqLibrary.tsx for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
| @copyright: Toufiquer, 9 December, 2026
|-----------------------------------------
*/

"use client";

import { Copy, Eye, FolderInput, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";

import { useConfirmDelete } from "@/components/confirm-delete-provider";
import { toast } from "@/components/ui/global-toast";
import { LoadingState } from "@/components/ui/loading-state";
import { MCQ_TYPES } from "@/lib/dashboard/mcq-exams";
import type { McqExamKind, McqExamSummary, McqNameSort } from "@/lib/dashboard/mcq-exams";
import { mcqSharePath } from "@/lib/dashboard/mcq-short-link";
import { useDeleteMcqExamMutation, useGetMcqExamsQuery } from "@/redux/features/dashboard/mcq-exams/mcqExamsSlice";

import { McqError, McqPagination, mcqApiError } from "./mcq-ui";
import { McqExamDownload } from "./McqDownload";
import McqMoveDialog from "./McqMoveDialog";
import McqNameSortControl from "./McqNameSort";

export default function McqLibrary({
  kind,
  canUpdate,
  canDelete,
  onEdit,
  onView,
}: {
  kind: McqExamKind;
  canUpdate: boolean;
  canDelete: boolean;
  onEdit: (id: string) => void;
  onView: (id: string) => void;
}) {
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<McqNameSort>("name-asc");
  const [moving, setMoving] = useState<McqExamSummary | null>(null);
  const query = useGetMcqExamsQuery({ page, kind, sort }, { refetchOnMountOrArgChange: 60, refetchOnReconnect: true });
  const [remove, removing] = useDeleteMcqExamMutation();
  const confirm = useConfirmDelete();
  const plural = kind === "workbook" ? MCQ_TYPES[kind].plural : MCQ_TYPES[kind].plural.toLowerCase();
  async function destroy(item: McqExamSummary) {
    if (
      !(await confirm(
        `Delete "${item.title}"? This permanently deletes its registrations, attempts and results across all batches.`,
      ))
    )
      return;
    const previousPage = query.currentData?.items.length === 1 && page > 1;
    try {
      await remove(item.id).unwrap();
      if (previousPage) setPage(page - 1);
      toast.success("Assessment deleted.");
    } catch (error) {
      toast.error(mcqApiError(error));
    }
  }
  async function copy(item: McqExamSummary) {
    try {
      await navigator.clipboard.writeText(
        new URL(mcqSharePath(item.slug, item.shortCode, undefined, item.shareAlias, kind), window.location.origin).href,
      );
      toast.success("Standalone link copied (no batch).");
    } catch {
      toast.error("Unable to copy the link.");
    }
  }
  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <McqNameSortControl
          label={plural}
          value={sort}
          onChange={(value) => {
            setSort(value);
            setPage(1);
          }}
        />
      </div>
      {query.error && <McqError error={query.error} retry={() => void query.refetch()} />}
      {query.isFetching && !query.currentData && <LoadingState label={`Loading ${plural}`} overlay />}
      {!query.isFetching && !query.error && !query.currentData?.items.length && (
        <div className="rounded-xm border border-dashed border-[#dfcfb3] bg-[#fffdfa] p-10 text-center text-sm text-stone-500">
          No {plural} yet. Create one to get started.
        </div>
      )}
      {query.currentData?.items.map((item) => (
        <article
          key={item.id}
          className="flex flex-wrap items-center gap-4 rounded-xm border border-[#eadfca] bg-white p-4 shadow-sm transition hover:border-amber-400 hover:shadow-md sm:p-5"
        >
          <div className="min-w-0 flex-[1_1_18rem]">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="break-words font-semibold text-stone-900">{item.title}</h3>
              <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium capitalize text-amber-800">
                {item.status}
              </span>
              <span className="rounded-full bg-stone-100 px-2.5 py-1 text-xs text-stone-600">
                {item.batchIds?.length
                  ? `${item.batchIds.length} batch${item.batchIds.length === 1 ? "" : "es"}`
                  : "Unassigned"}
              </span>
            </div>
            <p className="mt-2 text-sm text-stone-500">
              {item.questionCount} questions · {item.totalMarks} marks · {item.participants} participants
            </p>
          </div>
          {item.pending ? <span className="text-sm text-stone-500" role="status">Saving assessment…</span> : <div className="flex flex-wrap gap-2">
            <McqExamDownload id={item.id} answers={false} />
            <McqExamDownload id={item.id} answers />
            <button className="secondary-button" onClick={() => onView(item.id)} type="button">
              <Eye className="h-4 w-4" /> View
            </button>
            {canUpdate && (
              <>
                <button className="secondary-button" onClick={() => onEdit(item.id)} type="button">
                  <Pencil className="h-4 w-4" /> Edit
                </button>
                <button
                  aria-haspopup="dialog"
                  aria-label={`Move ${item.title}`}
                  className="secondary-button"
                  onClick={() => setMoving(item)}
                  type="button"
                >
                  <FolderInput className="h-4 w-4" /> Move
                </button>
              </>
            )}
            <button className="secondary-button" onClick={() => void copy(item)} type="button">
              <Copy className="h-4 w-4" /> Copy link
            </button>
            {canDelete && (
              <button
                className="secondary-button text-red-700"
                disabled={removing.isLoading}
                onClick={() => void destroy(item)}
                type="button"
              >
                <Trash2 className="h-4 w-4" /> Delete
              </button>
            )}
          </div>}
        </article>
      ))}
      <McqPagination page={page} pageSize={25} total={query.currentData?.total ?? 0} onChange={setPage} />
      {moving && canUpdate && (
        <McqMoveDialog
          item={moving}
          from={kind}
          onClose={() => setMoving(null)}
          onMoved={() => {
            if (query.currentData?.items.length === 1 && page > 1) setPage(page - 1);
            setMoving(null);
          }}
        />
      )}
    </div>
  );
}
