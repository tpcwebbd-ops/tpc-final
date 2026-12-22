/*
|-----------------------------------------
| setting up batch classes and private PDFs for the App
| @author: Codex
|-----------------------------------------
*/
"use client";


import { Dialog } from "@base-ui/react/dialog";
import { FileText, FolderOpen, Plus, Upload, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { useConfirmDelete } from "@/components/confirm-delete-provider";
import { toast } from "@/components/ui/global-toast";
import { LoadingState } from "@/components/ui/loading-state";
import type { McqBatchOption } from "@/lib/dashboard/mcq-exams";

type Pdf = { id: string; name: string; size: number };
type BatchClass = { id: string; title: string; classDate?: string | null; videoUrl?: string | null; pdfs: Pdf[] };
const endpoint = "/api/dashboard/mcq/v1/classes";
export default function McqBatchClasses({ batch, onClose, canCreate, canUpdate, canDelete }: { batch: McqBatchOption; onClose: () => void; canCreate: boolean; canUpdate: boolean; canDelete: boolean }) {
  const [items, setItems] = useState<BatchClass[]>([]);
  const [name, setName] = useState("");
  const [classDate, setClassDate] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const confirm = useConfirmDelete();
  const refresh = useCallback(async () => {
    const response = await fetch(`${endpoint}?${new URLSearchParams({ batchId: batch.id })}`, { cache: "no-store" });
    if (!response.ok) throw new Error("Could not load classes.");
    setItems(await response.json());
  }, [batch.id]);
  useEffect(() => {
    let active = true;
    fetch(`${endpoint}?${new URLSearchParams({ batchId: batch.id })}`, { cache: "no-store" })
      .then((response) => { if (!response.ok) throw new Error("Could not load classes."); return response.json(); })
      .then((data) => { if (active) setItems(data); })
      .catch((e: Error) => { if (active) setError(e.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [batch.id]);
  async function run(method: string, body: Record<string, string> | FormData) {
    setBusy(true);
    try {
      const response = await fetch(endpoint, { method, ...(body instanceof FormData ? { body } : { headers: { "Content-Type": "application/json" }, body: JSON.stringify({ batchId: batch.id, ...body }) }) });
      if (!response.ok) { const data = await response.json().catch(() => ({})); throw new Error(data.error || "Could not complete this action."); }
      await refresh();
      return true;
    } catch (e) { toast.error(e instanceof Error ? e.message : "Could not complete this action."); return false; }
    finally { setBusy(false); }
  }
  async function save() {
    if (!name.trim()) return;
    if (await run(editing ? "PATCH" : "POST", { title: name.trim(), classDate, videoUrl, ...(editing ? { classId: editing } : {}) })) { setName(""); setClassDate(""); setVideoUrl(""); setEditing(null); }
  }
  async function upload(classId: string, files: File[]) {
    for (const file of files) {
      const form = new FormData(); form.set("batchId", batch.id); form.set("classId", classId); form.set("file", file);
      if (!(await run("POST", form))) break;
    }
  }
  return <Dialog.Root open onOpenChange={(open) => { if (!open && !busy) onClose(); }}><Dialog.Portal>
    <Dialog.Backdrop className="fixed inset-0 z-[70] bg-stone-950/50 backdrop-blur-sm" />
    <Dialog.Popup className="fixed left-1/2 top-1/2 z-[80] flex max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-3xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-xm border border-[#eadfca] bg-white shadow-2xl outline-none">
      <div className="flex items-start justify-between gap-3 border-b border-[#eadfca] bg-[#fbf3e6] px-5 py-4 sm:px-6">
        <div><Dialog.Title className="flex items-center gap-2 text-lg font-semibold text-stone-900"><FolderOpen className="size-5 text-amber-800" aria-hidden="true" />{batch.title} · Classes & PDFs</Dialog.Title><Dialog.Description className="mt-1 text-sm text-stone-600">Create a class, then upload its PDFs. Files are available to authorized dashboard users; up to 8 MB per file.</Dialog.Description></div>
        <Dialog.Close aria-label="Close classes" disabled={busy} className="shrink-0 rounded-xm p-2 text-stone-600 transition hover:bg-white hover:text-stone-900 disabled:opacity-50"><X className="size-5" /></Dialog.Close>
      </div>
      <div className="min-h-0 overflow-y-auto p-4 sm:p-6">
        {(canCreate || (canUpdate && editing)) && <form className="space-y-3 rounded-xm border border-[#eadfca] bg-[#fffaf1] p-4" onSubmit={(event) => { event.preventDefault(); void save(); }}><p className="text-sm font-semibold text-stone-800">{editing ? "Edit class" : "Add a class"}</p><label className="block text-sm">Class name<input required className="input mt-1" value={name} onChange={(event) => setName(event.target.value)} maxLength={120} placeholder="e.g. Class 1" /></label><div className="grid gap-3 sm:grid-cols-2"><label className="block text-sm">Class date<input className="input mt-1" type="date" value={classDate} onChange={(event) => setClassDate(event.target.value)} /></label><label className="block text-sm">Video link (HTTPS)<input className="input mt-1" type="url" maxLength={2048} value={videoUrl} onChange={(event) => setVideoUrl(event.target.value)} placeholder="https://..." /></label></div><div className="flex gap-2"><button disabled={busy || !name.trim()} className="primary-button" type="submit"><Plus className="size-4" />{editing ? "Save class" : "Add class"}</button>{editing && <button className="secondary-button" type="button" onClick={() => { setEditing(null); setName(""); setClassDate(""); setVideoUrl(""); }}>Cancel</button>}</div></form>}
        <div className="mt-5 flex items-center justify-between"><h3 className="text-sm font-semibold text-stone-800">Classes <span className="font-normal text-stone-500">({items.length})</span></h3>{busy && <span role="status" className="text-sm text-amber-800">Saving…</span>}</div>
        {loading && <p role="status" className="py-4 text-sm">Loading classes…</p>}{error && <p role="alert" className="py-4 text-sm text-red-700">{error}</p>}
        {!loading && !error && !items.length && <p className="mt-3 rounded-xm border border-dashed border-[#dfcfb3] p-6 text-center text-sm text-stone-500">No classes yet. Add a class to upload PDFs.</p>}
        <div className="mt-3 space-y-3">{items.map((item) => <section key={item.id} className="overflow-hidden rounded-xm border border-[#eadfca]"><div className="flex flex-wrap items-center gap-2 bg-[#faf6ef] px-4 py-3"><FolderOpen aria-hidden="true" className="size-4 text-amber-800" /><h4 className="min-w-0 flex-1 break-words font-semibold text-stone-900">{item.title} <span className="text-xs font-normal text-stone-500">({item.pdfs.length} PDFs){item.classDate ? ` · ${item.classDate}` : ""}</span></h4>{canUpdate && <button type="button" className="rounded-xm px-2 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-100" onClick={() => { setEditing(item.id); setName(item.title); setClassDate(item.classDate ?? ""); setVideoUrl(item.videoUrl ?? ""); }}>Edit</button>}{canDelete && <button type="button" disabled={busy || item.pdfs.length > 0} title={item.pdfs.length ? "Remove PDFs first" : "Delete class"} className="rounded-xm px-2 py-1 text-xs text-red-700 hover:bg-red-50 disabled:opacity-50" onClick={() => void (async () => { if (await confirm(`Delete class "${item.title}"?`, { confirmLabel: "Delete" })) await run("DELETE", { classId: item.id }); })()}>Delete</button>}</div>
          <div className="p-4">{item.pdfs.length ? <ul className="divide-y divide-stone-100">{item.pdfs.map((pdf) => <li key={pdf.id} className="flex flex-wrap items-center gap-3 py-2 text-sm first:pt-0"><FileText aria-hidden="true" className="size-4 shrink-0 text-amber-700" /><div className="min-w-[120px] flex-1"><span className="block break-all font-medium text-stone-800">{pdf.name}</span><span className="text-xs text-stone-500">{Math.ceil(pdf.size / 1024)} KB</span></div><a className="font-semibold text-amber-900 hover:underline" href={`${endpoint}?${new URLSearchParams({ batchId: batch.id, classId: item.id, fileId: pdf.id, view: "inline" })}`} target="_blank" rel="noopener noreferrer">View<span className="sr-only"> {pdf.name} in a new tab</span></a><a className="text-stone-600 hover:underline" href={`${endpoint}?${new URLSearchParams({ batchId: batch.id, classId: item.id, fileId: pdf.id })}`}>Download<span className="sr-only"> {pdf.name}</span></a>{canDelete && <button type="button" disabled={busy} className="text-xs text-red-700 hover:underline" onClick={() => void (async () => { if (await confirm(`Delete "${pdf.name}"?`, { confirmLabel: "Delete" })) await run("DELETE", { classId: item.id, fileId: pdf.id }); })()}>Delete</button>}</li>)}</ul> : <p className="text-sm text-stone-500">No PDFs uploaded yet.</p>}
          {canCreate && <label className={`mt-3 inline-flex items-center gap-2 rounded-xm border border-[#e7dbc7] bg-white px-3 py-2 text-sm font-semibold text-amber-900 transition hover:border-amber-500 hover:bg-amber-50 ${busy ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}><Upload className="size-4" />Upload PDFs<input className="sr-only" type="file" accept="application/pdf,.pdf" multiple disabled={busy} onChange={(event) => { const files = Array.from(event.currentTarget.files ?? []); event.currentTarget.value = ""; void upload(item.id, files); }} /></label>}</div>
        </section>)}</div>
      </div>
    </Dialog.Popup>
        {(loading || busy) && <LoadingState label={loading ? "Loading classes" : "Updating classes"} overlay />}
  </Dialog.Portal></Dialog.Root>;
}
