/*
|-----------------------------------------
| setting up batch details dialog
| @author: Codex
|-----------------------------------------
*/
"use client";

import { Dialog } from "@base-ui/react/dialog";
import { Eye, X } from "lucide-react";
import Image from "next/image";
import { useState } from "react";

import { LoadingState } from "@/components/ui/loading-state";
import type { McqBatchOption } from "@/lib/dashboard/mcq-exams";

import McqBatchSchedule from "./McqBatchSchedule";

export function formatBatchTime(value: string | null | undefined, format: "12" | "24" = "12") {
  if (!value || !/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) return "Not set";
  if (format === "24") return value;
  const hour = Number(value.slice(0, 2));
  return `${hour % 12 || 12}:${value.slice(3)} ${hour >= 12 ? "PM" : "AM"}`;
}

export default function McqBatchDetails({ batch, canUpdate }: { batch: McqBatchOption; canUpdate: boolean }) {
  const [busy, setBusy] = useState(false);
  const facts = [
    ["Course duration", batch.courseDuration || "Not set"],
    ["Batch size", batch.displayBatchSize || "Not set"],
    ["Fee per student", batch.studentFee == null ? "Not set" : `৳${batch.studentFee.toLocaleString()}`],
    ["Start date", batch.startDate || "Not set"], ["End date", batch.endDate || "Not set"],
    ["Start time", formatBatchTime(batch.startTime, batch.timeFormat)], ["End time", formatBatchTime(batch.endTime, batch.timeFormat)],
    ["Time format", batch.timeFormat === "24" ? "24-hour" : "12-hour (AM/PM)"],
  ];
  return <Dialog.Root onOpenChange={(open, event) => { if (!open && busy) event.cancel(); }}>
    <Dialog.Trigger aria-label={`View ${batch.title}`} title="View batch" className="shrink-0 rounded-xm p-2 text-amber-900 transition hover:bg-white/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-800"><Eye className="h-4 w-4" /></Dialog.Trigger>
    <Dialog.Portal>
      <Dialog.Backdrop className="fixed inset-0 z-[70] bg-stone-950/50 backdrop-blur-sm" />
      <Dialog.Popup className="fixed left-1/2 top-1/2 z-[80] flex max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-xm border border-[#eadfca] bg-white shadow-2xl outline-none">
        <div className="flex items-start justify-between gap-3 border-b border-[#eadfca] bg-[#fbf3e6] px-5 py-4 sm:px-6"><div><Dialog.Title className="break-words text-lg font-semibold text-stone-900">{batch.title}</Dialog.Title><Dialog.Description className="mt-1 text-sm text-stone-600">Course details and weekly class schedule</Dialog.Description></div><Dialog.Close disabled={busy} aria-label="Close batch details" className="shrink-0 rounded-xm p-2 text-stone-600 hover:bg-white"><X className="size-5" /></Dialog.Close></div>
        <div className="min-h-0 space-y-5 overflow-y-auto p-5 sm:p-6">
          {batch.imageUrl && <div className="relative h-48 overflow-hidden rounded-xm bg-[#fffaf0]"><Image alt={`${batch.title} batch`} src={batch.imageUrl} fill sizes="(max-width: 768px) 90vw, 640px" className="object-contain" unoptimized /></div>}
          <div><h3 className="text-sm font-semibold text-stone-900">{batch.courseTitle || "Course name not set"}</h3><p className="mt-2 whitespace-pre-wrap break-words text-sm text-stone-600">{batch.courseDescription || "No course description has been added yet."}</p></div>
          <dl className="grid grid-cols-2 gap-2">{facts.map(([label, value]) => <div key={label} className="min-w-0 rounded-xm border border-[#eee2d1] bg-[#fffaf1] p-3"><dt className="text-xs text-stone-500">{label}</dt><dd className="mt-1 break-words text-sm font-semibold text-stone-800">{value}</dd></div>)}</dl>
          <p className="text-xs text-stone-500">Class times use Bangladesh time. An end time earlier than the start time means the next day.</p>
          <McqBatchSchedule batch={batch} canUpdate={canUpdate} onBusyChange={setBusy} />
        </div>
        <div className="border-t border-[#eadfca] bg-[#faf6ef] px-5 py-3 sm:px-6"><Dialog.Close disabled={busy} className="secondary-button">Close</Dialog.Close></div>
      </Dialog.Popup>
      {busy && <LoadingState label="Saving class schedule" overlay />}
    </Dialog.Portal>
  </Dialog.Root>;
}
