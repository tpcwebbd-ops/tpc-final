/*
|-----------------------------------------
| setting up McqBatchStudents.tsx for the App
| @author: Codex
|-----------------------------------------
*/
"use client";

import { Dialog } from "@base-ui/react/dialog";
import { useState } from "react";

import { MCQ_KINDS, MCQ_TYPES, type McqBatchOption } from "@/lib/dashboard/mcq-exams";
import { useGetMcqBatchStudentsQuery } from "@/redux/features/dashboard/mcq-exams/mcqExamsSlice";

import { McqError, McqPagination } from "./mcq-ui";

export default function McqBatchStudents({ batch, onClose }: { batch: McqBatchOption; onClose: () => void }) {
  const [page, setPage] = useState(1);
  const query = useGetMcqBatchStudentsQuery(batch.id, { refetchOnMountOrArgChange: true });
  return <Dialog.Root open onOpenChange={(open) => { if (!open) onClose(); }}>
    <Dialog.Portal>
      <Dialog.Backdrop className="fixed inset-0 z-[70] bg-stone-950/50" />
      <Dialog.Popup className="fixed left-1/2 top-1/2 z-[80] flex max-h-[85vh] w-[calc(100%-2rem)] max-w-3xl -translate-x-1/2 -translate-y-1/2 flex-col rounded-xm bg-white p-4 shadow-2xl outline-none sm:p-5">
        <Dialog.Title className="text-lg font-semibold">{batch.title} · Students</Dialog.Title>
        <Dialog.Description className="mt-1 text-sm text-stone-600">Participants are identified from attempts made through this batch’s links.</Dialog.Description>
        {query.isFetching && !query.currentData && <p className="py-6 text-sm" role="status">Loading students…</p>}
        {query.error && <McqError error={query.error} retry={() => void query.refetch()} />}
        {query.currentData && <div className="mt-3 min-h-0 overflow-y-auto">
          <p className="font-semibold">{query.currentData.students.length} unique students</p>
          <p className="mt-1 text-xs text-stone-600">Completed distinct assessments / assigned published assessments. Repeated submissions count once; in-progress attempts do not count as completed. Published totals include closed assessments and exclude drafts; open counts exclude closed assessments.</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">{MCQ_KINDS.map((kind) => <div key={kind} className="rounded-xm bg-amber-50 px-3 py-2 text-sm"><span>{MCQ_TYPES[kind].title}</span><strong className="float-right">{query.currentData!.available[kind]} open</strong></div>)}</div>
          {query.currentData.students.length ? <div className="mt-3 divide-y divide-stone-100">{query.currentData.students.slice((page - 1) * 25, page * 25).map((student) => <div key={student.id} className="py-3"><div className="flex flex-wrap justify-between gap-1"><strong className="break-words">{student.name}</strong><span className="text-sm text-stone-600">{student.mobile}</span></div><div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-stone-600">{MCQ_KINDS.map((kind) => <span key={kind}>{MCQ_TYPES[kind].title}: <strong>{student.completed[kind]} / {query.currentData!.published[kind]}</strong></span>)}</div></div>)}</div> : <p className="py-5 text-sm text-stone-500">No students have started an assessment in this batch.</p>}
          <McqPagination page={page} pageSize={25} total={query.currentData.students.length} onChange={setPage} />
        </div>}
        <div className="mt-4"><Dialog.Close className="secondary-button">Close</Dialog.Close></div>
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>;
}
