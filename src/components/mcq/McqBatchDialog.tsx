/*
|-----------------------------------------
| setting up practice quiz batch editing
|-----------------------------------------
*/

"use client";

import { Dialog } from "@base-ui/react/dialog";
import { useState, type FormEvent } from "react";

import { toast } from "@/components/ui/global-toast";
import { LoadingState } from "@/components/ui/loading-state";
import type { McqBatchOption } from "@/lib/dashboard/mcq-exams";
import { useSaveMcqBatchMutation } from "@/redux/features/dashboard/mcq-exams/mcqExamsSlice";

import { mcqApiError } from "./mcq-ui";

export default function McqBatchDialog({ batch, initialTitle, onClose }: { batch?: McqBatchOption; initialTitle?: string; onClose: () => void; onSaveError?: (title: string, batch?: McqBatchOption) => void }) {
  const [title, setTitle] = useState(initialTitle ?? batch?.title ?? "");
  const [startDate, setStartDate] = useState(batch?.startDate ?? "");
  const [endDate, setEndDate] = useState(batch?.endDate ?? "");
  const [studentFee, setStudentFee] = useState(batch?.studentFee?.toString() ?? "");
  const [save, { isLoading }] = useSaveMcqBatchMutation();
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      await save({ title: title.trim(), startDate: startDate || null, endDate: endDate || null, studentFee: studentFee === "" ? null : Number(studentFee), ...(batch ? { id: batch.id } : {}) }).unwrap();
      onClose();
      toast.success(batch ? "Batch updated." : "Batch created.");
    } catch (error) {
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
        <Dialog.Popup className="fixed left-1/2 top-1/2 z-[80] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xm border border-[#eadfca] bg-white p-5 shadow-2xl outline-none">
          <Dialog.Title className="text-lg font-semibold">{batch ? "Edit batch" : "New batch"}</Dialog.Title>
          <Dialog.Description className="mt-1 text-sm text-stone-600">Set the batch dates and fee per student.</Dialog.Description>
          <form className="mt-4 space-y-4" onSubmit={(event) => void submit(event)}>
            <label className="block text-sm font-medium">
              Batch name
              <input
                autoFocus
                className="input mt-1"
                maxLength={120}
                onChange={(event) => setTitle(event.target.value)}
                required
                value={title}
              />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-sm font-medium">Start date<input className="input mt-1" type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} /></label>
              <label className="block text-sm font-medium">End date<input className="input mt-1" type="date" min={startDate || undefined} value={endDate} onChange={(event) => setEndDate(event.target.value)} /></label>
            </div>
            <label className="block text-sm font-medium">Fee per student (৳)<input className="input mt-1" type="number" min="0" max="999999999" step="1" value={studentFee} onChange={(event) => setStudentFee(event.target.value)} placeholder="Not set" /></label>
            <div className="flex gap-2">
              <button className="primary-button" disabled={isLoading || !title.trim()} type="submit">
                Save batch
              </button>
              <button className="secondary-button" disabled={isLoading} onClick={onClose} type="button">
                Cancel
              </button>
            </div>
          </form>
        </Dialog.Popup>
        {isLoading && <LoadingState label="Saving batch" overlay />}
      </Dialog.Portal>
    </Dialog.Root>
  );
}
