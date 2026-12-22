/* setting up moves between assessment libraries */
"use client";


import { Dialog } from "@base-ui/react/dialog";
import { LoaderCircle } from "lucide-react";
import { useState } from "react";

import { toast } from "@/components/ui/global-toast";
import { LoadingState } from "@/components/ui/loading-state";
import { MCQ_KINDS, MCQ_TYPES, type McqExamKind, type McqExamSummary } from "@/lib/dashboard/mcq-exams";
import { useMoveMcqExamMutation } from "@/redux/features/dashboard/mcq-exams/mcqExamsSlice";

import { mcqApiError } from "./mcq-ui";

export default function McqMoveDialog({
  item,
  from,
  onClose,
  onMoved,
}: {
  item: McqExamSummary;
  from: McqExamKind;
  onClose: () => void;
  onMoved: () => void;
}) {
  const [to, setTo] = useState<McqExamKind | null>(null);
  const [move, { isLoading }] = useMoveMcqExamMutation();

  async function confirmMove() {
    if (!to || isLoading) return;
    try {
      const { linksPending } = await move({ id: item.id, from, to }).unwrap();
      onMoved();
      if (linksPending) {
        toast.info(`Moved to ${MCQ_TYPES[to].title}. Reopen Batch to refresh the share links.`, { duration: 8000 });
      } else {
        toast.success(`Moved “${item.title}” to ${MCQ_TYPES[to].title}.`);
      }
    } catch (error) {
      onClose();
      toast.error(mcqApiError(error));
    }
  }

  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open && !isLoading) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-[70] bg-stone-950/50 backdrop-blur-sm" />
        <Dialog.Popup className="mcq-dashboard fixed left-1/2 top-1/2 z-[80] max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xm border border-[#eadfca] bg-white p-5 shadow-2xl outline-none">
          <Dialog.Title className="text-lg font-semibold text-stone-900">Move assessment</Dialog.Title>
          <Dialog.Description className="mt-1 break-words text-sm text-stone-600">
            Move <strong className="text-stone-900">“{item.title}”</strong> from {MCQ_TYPES[from].title}. Questions,
            batch assignments and results will stay with it.
          </Dialog.Description>
          <fieldset className="my-4 space-y-2" disabled={isLoading}>
            <legend className="text-sm font-semibold text-stone-800">Move to</legend>
            {MCQ_KINDS.filter((kind) => kind !== from).map((kind) => (
              <label
                key={kind}
                className="flex cursor-pointer items-center gap-3 rounded-xm border border-[#eadfca] p-3 text-sm font-medium text-stone-800 hover:bg-amber-50 has-checked:border-amber-500 has-checked:bg-amber-50"
              >
                <input
                  className="size-4 accent-amber-700"
                  type="radio"
                  name="destination"
                  value={kind}
                  checked={to === kind}
                  onChange={() => setTo(kind)}
                />
                {MCQ_TYPES[kind].title}
              </label>
            ))}
          </fieldset>
          <p className="rounded-xm bg-amber-50 p-3 text-sm text-amber-900">
            Share links will change. Copy and share the new links after moving.
          </p>
          <div className="mt-5 flex flex-wrap justify-end gap-2">
            <Dialog.Close className="secondary-button" disabled={isLoading}>
              Cancel
            </Dialog.Close>
            <button
              className="primary-button"
              disabled={!to || isLoading}
              onClick={() => void confirmMove()}
              type="button"
            >
              {isLoading && <LoaderCircle className="size-4 animate-spin" />}
              {isLoading ? "Moving…" : to ? `Move to ${MCQ_TYPES[to].title}` : "Move"}
            </button>
          </div>
        </Dialog.Popup>
        {isLoading && <LoadingState label="Moving assessment" overlay />}
      </Dialog.Portal>
    </Dialog.Root>
  );
}
