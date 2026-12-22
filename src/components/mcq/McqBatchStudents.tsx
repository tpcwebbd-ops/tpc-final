/*
|-----------------------------------------
| setting up McqBatchStudents.tsx for the App
| @author: Codex
|-----------------------------------------
*/
"use client";


import { Dialog } from "@base-ui/react/dialog";
import { ArrowDownUp, UsersRound, X } from "lucide-react";
import { useState } from "react";

import { toast } from "@/components/ui/global-toast";
import { LoadingState } from "@/components/ui/loading-state";
import { MCQ_KINDS, MCQ_TYPES, type McqBatchOption } from "@/lib/dashboard/mcq-exams";
import { useGetMcqBatchStudentsQuery } from "@/redux/features/dashboard/mcq-exams/mcqExamsSlice";

import { McqError, McqPagination } from "./mcq-ui";

export default function McqBatchStudents({ batch, canUpdate, onClose }: { batch: McqBatchOption; canUpdate: boolean; onClose: () => void }) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [sort, setSort] = useState<"asc" | "desc">("asc");
  const [linking, setLinking] = useState<{ id: string; name: string; mobile: string } | null>(null);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const query = useGetMcqBatchStudentsQuery(batch.id, { refetchOnMountOrArgChange: true });
  const data = query.currentData;
  const currentPage = Math.min(page, Math.max(1, Math.ceil((data?.students.length ?? 0) / pageSize)));
  const students = [...(data?.students ?? [])].sort((a, b) => {
    const nameOrder = a.name.localeCompare(b.name, undefined, { sensitivity: "base", numeric: true });
    return (sort === "asc" ? nameOrder : -nameOrder) || a.mobile.localeCompare(b.mobile);
  });
  async function changeLink(action: "link" | "unlink") {
    if (!linking || !email.trim()) return;
    setBusy(true);
    try {
      const response = await fetch("/api/dashboard/mcq/v1/student-link", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, batchId: batch.id, studentId: linking.id, email: email.trim() }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not update account link.");
      toast.success(action === "link" ? "Student account linked." : "Student account unlinked.");
      setLinking(null); setEmail("");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not update account link."); }
    finally { setBusy(false); }
  }
  return <Dialog.Root open onOpenChange={(open) => { if (!open) onClose(); }}>
    <Dialog.Portal>
      <Dialog.Backdrop className="fixed inset-0 z-[70] bg-stone-950/50 backdrop-blur-sm" />
      <Dialog.Popup className="fixed left-1/2 top-1/2 z-[80] flex max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-5xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-xm border border-[#eadfca] bg-white shadow-2xl outline-none">
        <div className="flex items-center justify-between gap-3 border-b border-[#eadfca] bg-[#fbf3e6] px-5 py-4 sm:px-6">
          <Dialog.Title className="flex min-w-0 items-center gap-2 text-lg font-semibold text-stone-900"><UsersRound aria-hidden="true" className="size-5 shrink-0 text-amber-800" /><span className="break-words">{batch.title} · Students {data && <span className="text-sm font-normal text-stone-600">({data.students.length})</span>}</span></Dialog.Title>
          <Dialog.Description className="sr-only">Students and assessment completion in this batch.</Dialog.Description>
          <Dialog.Close aria-label="Close students" className="shrink-0 rounded-xm p-2 text-stone-600 transition hover:bg-white hover:text-stone-900"><X className="size-5" /></Dialog.Close>
        </div>
        <div className="min-h-0 overflow-y-auto">
          {query.isFetching && !data && <p className="py-6 text-sm" role="status">Loading students…</p>}
          {query.error && <McqError error={query.error} retry={() => void query.refetch()} />}
          {data && <>
            <div className="flex justify-end border-b border-[#eadfca] px-4 py-3"><button type="button" className="secondary-button" onClick={() => { setSort((value) => value === "asc" ? "desc" : "asc"); setPage(1); }} aria-label={`Sort students by name, currently ${sort === "asc" ? "A to Z" : "Z to A"}`}><ArrowDownUp className="size-4" aria-hidden="true" /> Name: {sort === "asc" ? "A–Z" : "Z–A"}</button></div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] text-left text-sm">
                <thead className="bg-[#faf6ef] text-xs font-semibold text-stone-600"><tr><th scope="col" className="px-4 py-3">#</th><th scope="col" className="px-4 py-3">Name</th><th scope="col" className="px-4 py-3">WhatsApp number</th>{MCQ_KINDS.map((kind) => <th key={kind} scope="col" className="px-4 py-3">{MCQ_TYPES[kind].title}</th>)}</tr></thead>
                <tbody className="divide-y divide-stone-100">{students.slice((currentPage - 1) * pageSize, currentPage * pageSize).map((student, index) => <tr key={student.id} className="transition hover:bg-amber-50/40"><td className="px-4 py-3 text-stone-500">{(currentPage - 1) * pageSize + index + 1}</td><th scope="row" className="px-4 py-3 font-semibold text-stone-800">{student.name}{canUpdate && /^\d{6}$/.test(student.id) && <button type="button" className="mt-1 block text-xs font-medium text-amber-800 hover:underline" onClick={() => { setLinking(student); setEmail(""); }}>Manage account</button>}</th><td className="whitespace-nowrap px-4 py-3 text-stone-600">{student.mobile}</td>{MCQ_KINDS.map((kind) => <td key={kind} className="px-4 py-3"><span className="inline-flex rounded-xm bg-amber-50 px-2.5 py-1 font-medium tabular-nums text-amber-900" aria-label={`${student.completed[kind]} of ${data.published[kind]} completed`}>{student.completed[kind]} / {data.published[kind]}</span></td>)}</tr>)}</tbody>
              </table>
              {!data.students.length && <p className="px-4 py-8 text-center text-sm text-stone-500">No students have started an assessment in this batch.</p>}
            </div>
            {linking && <form className="space-y-3 border-t border-[#eadfca] bg-amber-50 p-4" onSubmit={(event) => { event.preventDefault(); void changeLink("link"); }}><p className="text-sm font-semibold">Link account for {linking.name} · {linking.mobile} · ID {linking.id}</p><p className="text-xs text-stone-600">Confirm the account belongs to this student and that they may access this batch. Link each batch separately.</p><label className="block text-sm font-medium">Verified account email<input required type="email" className="input mt-1" value={email} onChange={(event) => setEmail(event.target.value)} /></label><div className="flex flex-wrap gap-2"><button type="submit" disabled={busy || !email.trim()} className="primary-button">Link account</button><button type="button" disabled={busy || !email.trim()} className="secondary-button" onClick={() => void changeLink("unlink")}>Unlink account</button><button type="button" disabled={busy} className="secondary-button" onClick={() => setLinking(null)}>Cancel</button></div></form>}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#eadfca] px-4 py-3"><label className="flex items-center gap-2 text-sm text-stone-600">Rows per page <select className="rounded-xm border border-[#e7dbc7] bg-white px-2 py-1.5" value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1); }}>{[10, 25, 50, 100].map((size) => <option key={size} value={size}>{size}</option>)}</select></label><div className="[&>div]:mt-0"><McqPagination page={currentPage} pageSize={pageSize} total={data.students.length} onChange={setPage} alwaysShow /></div></div>
          </>}
        </div>
      </Dialog.Popup>
        {((query.isFetching && !data) || busy) && <LoadingState label={busy ? "Updating student account" : "Loading students"} overlay />}
    </Dialog.Portal>
  </Dialog.Root>;
}
