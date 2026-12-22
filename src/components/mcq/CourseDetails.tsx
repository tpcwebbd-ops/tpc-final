/*
|-----------------------------------------
| setting up course details dialog
|-----------------------------------------
*/
"use client";

import { Dialog } from "@base-ui/react/dialog";
import { BookOpen, X } from "lucide-react";
import type { ReactNode } from "react";

type Course = {
  title: string;
  courseTitle: string | null;
  description: string | null;
  duration: string | null;
  batchSize: string | null;
  fee: number | null;
  startDate: string | null;
  endDate: string | null;
};

export default function CourseDetails({ course, children, triggerClassName = "secondary-button" }: { course: Course; children?: ReactNode; triggerClassName?: string }) {
  const facts = [
    { label: "Batch", value: course.title },
    { label: "Course duration", value: course.duration || "Not set" },
    { label: "Batch size", value: course.batchSize || "Not set" },
    { label: "Course fee", value: course.fee == null ? "Not set" : `৳${course.fee.toLocaleString()}` },
    { label: "Start date", value: course.startDate || "Not set" },
    { label: "End date", value: course.endDate || "Not set" },
  ];
  return <Dialog.Root>
    <Dialog.Trigger className={triggerClassName}>View Details</Dialog.Trigger>
    <Dialog.Portal>
      <Dialog.Backdrop className="fixed inset-0 z-[70] bg-stone-950/50 backdrop-blur-sm" />
      <Dialog.Popup className="fixed left-1/2 top-1/2 z-[80] flex max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-xm border border-[#eadfca] bg-white shadow-2xl outline-none">
        <div className="flex items-start justify-between gap-3 border-b border-[#eadfca] bg-[#fbf3e6] px-5 py-4 sm:px-6">
          <div className="flex min-w-0 items-start gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-xm bg-amber-100 text-amber-800"><BookOpen className="size-5" aria-hidden="true" /></span><div className="min-w-0"><Dialog.Title className="break-words text-lg font-semibold text-stone-900">{course.courseTitle || course.title}</Dialog.Title><Dialog.Description className="mt-1 text-sm text-stone-600">Course and batch details</Dialog.Description></div></div>
          <Dialog.Close aria-label="Close course details" className="shrink-0 rounded-xm p-2 text-stone-600 transition hover:bg-white hover:text-stone-900"><X className="size-5" /></Dialog.Close>
        </div>
        <div className="min-h-0 overflow-y-auto p-5 sm:p-6">
          <h3 className="text-sm font-semibold text-stone-900">About this course</h3><p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-stone-600">{course.description || "No course description has been added yet."}</p>
          <dl className="mt-5 grid gap-3 sm:grid-cols-2">{facts.map((fact) => <div key={fact.label} className="min-w-0 rounded-xm border border-[#eee2d1] bg-[#fffaf1] p-3"><dt className="text-xs text-stone-500">{fact.label}</dt><dd className="mt-1 break-words text-sm font-semibold text-stone-800">{fact.value}</dd></div>)}</dl>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#eadfca] bg-[#faf6ef] px-5 py-3 sm:px-6"><Dialog.Close className="secondary-button">Close</Dialog.Close>{children}</div>
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>;
}
