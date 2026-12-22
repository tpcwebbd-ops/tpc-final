/*
|-----------------------------------------
| setting up practice quiz batch editing
|-----------------------------------------
*/

"use client";

import { Dialog } from "@base-ui/react/dialog";
import { Pencil, Plus, X } from "lucide-react";
import Image from "next/image";
import { useState, type FormEvent } from "react";

import ImagePickerModal from "@/components/dashboard-ui/ImagePickerModal";
import { toast } from "@/components/ui/global-toast";
import { LoadingState } from "@/components/ui/loading-state";
import type { McqBatchOption } from "@/lib/dashboard/mcq-exams";
import { useSaveMcqBatchMutation } from "@/redux/features/dashboard/mcq-exams/mcqExamsSlice";

import { mcqApiError } from "./mcq-ui";

export default function McqBatchDialog({ batch, initialTitle, onClose }: { batch?: McqBatchOption; initialTitle?: string; onClose: () => void; onSaveError?: (title: string, batch?: McqBatchOption) => void }) {
  const [title, setTitle] = useState(initialTitle ?? batch?.title ?? "");
  const [imageUrl, setImageUrl] = useState(batch?.imageUrl ?? "");
  const [imagePickerOpen, setImagePickerOpen] = useState(false);
  const [startDate, setStartDate] = useState(batch?.startDate ?? "");
  const [endDate, setEndDate] = useState(batch?.endDate ?? "");
  const [startTime, setStartTime] = useState(batch?.startTime ?? "");
  const [endTime, setEndTime] = useState(batch?.endTime ?? "");
  const [timeFormat, setTimeFormat] = useState<"12" | "24">(batch?.timeFormat ?? "12");
  const [studentFee, setStudentFee] = useState(batch?.studentFee?.toString() ?? "");
  const [courseTitle, setCourseTitle] = useState(batch?.courseTitle ?? "");
  const [courseDescription, setCourseDescription] = useState(batch?.courseDescription ?? "");
  const [courseDuration, setCourseDuration] = useState(batch?.courseDuration ?? "");
  const [displayBatchSize, setDisplayBatchSize] = useState(batch?.displayBatchSize ?? "");
  const [save, { isLoading }] = useSaveMcqBatchMutation();
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      await save({ title: title.trim(), imageUrl: imageUrl || null, startDate: startDate || null, endDate: endDate || null, startTime: startTime || null, endTime: endTime || null, timeFormat, studentFee: studentFee === "" ? null : Number(studentFee), courseTitle, courseDescription, courseDuration, displayBatchSize, ...(batch ? { id: batch.id } : {}) }).unwrap();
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
        <Dialog.Popup className="fixed left-1/2 top-1/2 z-[80] flex max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-3xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-xm border border-[#eadfca] bg-white shadow-2xl outline-none">
          <div className="flex items-center justify-between gap-3 border-b border-[#eadfca] bg-[#fbf3e6] px-5 py-4 sm:px-6">
            <Dialog.Title className="flex min-w-0 items-center gap-2 text-lg font-semibold text-stone-900">{batch ? <Pencil aria-hidden="true" className="size-5 shrink-0 text-amber-800" /> : <Plus aria-hidden="true" className="size-5 shrink-0 text-amber-800" />}<span className="break-words">{batch ? `Edit ${batch.title}` : "New batch"}</span></Dialog.Title>
            <Dialog.Description className="sr-only">Set the batch dates and course details.</Dialog.Description>
            <Dialog.Close aria-label="Close batch editor" disabled={isLoading} className="shrink-0 rounded-xm p-2 text-stone-600 transition hover:bg-white hover:text-stone-900 disabled:opacity-50"><X className="size-5" /></Dialog.Close>
          </div>
          <form className="flex min-h-0 flex-col" onSubmit={(event) => void submit(event)}>
            <div className="min-h-0 space-y-4 overflow-y-auto p-5 sm:p-6">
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
            <fieldset className="rounded-xm border border-[#eadfca] p-3">
              <legend className="px-1 text-sm font-semibold">Batch picture</legend>
              {imageUrl ? <div className="relative mb-3 h-40 overflow-hidden rounded-xm bg-[#fffaf0]"><Image alt={`Preview of ${title || "batch"}`} src={imageUrl} fill sizes="(max-width: 768px) 90vw, 720px" className="object-contain" unoptimized /></div> : <p className="mb-3 text-sm text-stone-500">No picture selected.</p>}
              <div className="flex flex-wrap gap-2"><button className="secondary-button" type="button" onClick={() => setImagePickerOpen(true)}>{imageUrl ? "Change picture" : "Choose or upload picture"}</button>{imageUrl && <button className="secondary-button" type="button" onClick={() => setImageUrl("")}>Remove picture</button>}</div>
            </fieldset>
            <label className="block text-sm font-medium">Course name<input className="input mt-1" maxLength={120} value={courseTitle} onChange={(event) => setCourseTitle(event.target.value)} placeholder="English Intensive Care" /></label>
            <label className="block text-sm font-medium">Course description<textarea className="input mt-1 min-h-24" maxLength={1000} value={courseDescription} onChange={(event) => setCourseDescription(event.target.value)} /></label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-sm font-medium">Course duration<input className="input mt-1" maxLength={120} value={courseDuration} onChange={(event) => setCourseDuration(event.target.value)} placeholder="৩ মাস" /></label>
              <label className="block text-sm font-medium">Batch size (display only)<input className="input mt-1" maxLength={120} value={displayBatchSize} onChange={(event) => setDisplayBatchSize(event.target.value)} placeholder="সর্বোচ্চ ১০ জন" /></label>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-sm font-medium">Start date<input className="input mt-1" type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} /></label>
              <label className="block text-sm font-medium">End date<input className="input mt-1" type="date" min={startDate || undefined} value={endDate} onChange={(event) => setEndDate(event.target.value)} /></label>
            </div>
            <fieldset className="space-y-3 rounded-xm border border-[#eadfca] p-3">
              <legend className="px-1 text-sm font-semibold">Class time · Bangladesh time</legend>
              <label className="block text-sm font-medium">Time format<select className="input mt-1" value={timeFormat} onChange={(event) => setTimeFormat(event.target.value as "12" | "24")}><option value="12">12-hour (AM/PM)</option><option value="24">24-hour</option></select></label>
              <div className="grid gap-3 sm:grid-cols-2"><TimeField label="Start time" value={startTime} format={timeFormat} onChange={setStartTime} /><TimeField label="End time" value={endTime} format={timeFormat} onChange={setEndTime} /></div>
              <p className="text-xs text-stone-500">If the end time is earlier than the start time, the class ends the next day.</p>
            </fieldset>
            <label className="block text-sm font-medium">Course fee per student (৳)<input className="input mt-1" type="number" min="0" max="999999999" step="1" value={studentFee} onChange={(event) => setStudentFee(event.target.value)} placeholder="Not set" /><span className="mt-1 block text-xs font-normal text-stone-500">Also used for student billing.</span></label>
            </div>
            <div className="flex flex-wrap justify-end gap-2 border-t border-[#eadfca] bg-[#faf6ef] px-5 py-3 sm:px-6">
              <button className="secondary-button" disabled={isLoading} onClick={onClose} type="button">
                Cancel
              </button>
              <button className="primary-button" disabled={isLoading || !title.trim()} type="submit">
                Save batch
              </button>
            </div>
          </form>
          {imagePickerOpen && <Dialog.Root open onOpenChange={(open) => { if (!open) setImagePickerOpen(false); }}>
            <Dialog.Portal>
              <Dialog.Popup aria-label="Choose batch picture" className="fixed inset-0 z-[110] outline-none">
                <ImagePickerModal close={() => setImagePickerOpen(false)} onSelect={(url) => { setImageUrl(url); setImagePickerOpen(false); }} selectedUrl={imageUrl} title="Choose batch picture" description="Choose an image from Media Library or upload a new one." />
              </Dialog.Popup>
            </Dialog.Portal>
          </Dialog.Root>}
        </Dialog.Popup>
        {isLoading && <LoadingState label="Saving batch" overlay />}
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function TimeField({ label, value, format, onChange }: { label: string; value: string; format: "12" | "24"; onChange: (value: string) => void }) {
  const hour24 = value ? Number(value.slice(0, 2)) : 0;
  const minute = value ? value.slice(3, 5) : "00";
  const selectedHour = format === "12" ? String(hour24 % 12 || 12) : String(hour24);
  const hours = Array.from({ length: format === "12" ? 12 : 24 }, (_, index) => format === "12" ? index + 1 : index);
  const setHour = (hour: number, period = hour24 >= 12 ? "PM" : "AM") => {
    const next = format === "12" ? (hour % 12) + (period === "PM" ? 12 : 0) : hour;
    onChange(`${String(next).padStart(2, "0")}:${minute}`);
  };
  return <fieldset className="min-w-0"><legend className="text-sm font-medium">{label}</legend><div className="mt-1 flex gap-1">
    <select aria-label={`${label} hour`} className="input min-w-0 flex-1" value={value ? selectedHour : ""} onChange={(event) => event.target.value ? setHour(Number(event.target.value)) : onChange("")}><option value="">Not set</option>{hours.map((hour) => <option key={hour} value={hour}>{String(hour).padStart(2, "0")}</option>)}</select>
    <select aria-label={`${label} minute`} className="input min-w-0 flex-1" value={minute} disabled={!value} onChange={(event) => onChange(`${value.slice(0, 2)}:${event.target.value}`)}>{Array.from({ length: 60 }, (_, index) => String(index).padStart(2, "0")).map((item) => <option key={item} value={item}>{item}</option>)}</select>
    {format === "12" && <select aria-label={`${label} AM or PM`} className="input min-w-0 flex-1" value={hour24 >= 12 ? "PM" : "AM"} disabled={!value} onChange={(event) => setHour(Number(selectedHour), event.target.value)}><option>AM</option><option>PM</option></select>}
  </div></fieldset>;
}
