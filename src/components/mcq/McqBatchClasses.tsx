/*
|-----------------------------------------
| setting up batch classes and private PDFs for the App
| @author: Codex
|-----------------------------------------
*/
"use client";

import { Dialog } from "@base-ui/react/dialog";
import { useCallback, useEffect, useState } from "react";

import { useConfirmDelete } from "@/components/confirm-delete-provider";
import { toast } from "@/components/ui/global-toast";
import type { McqBatchOption } from "@/lib/dashboard/mcq-exams";

type Pdf = { id: string; name: string; size: number };
type BatchClass = { id: string; title: string; pdfs: Pdf[] };
const endpoint = "/api/dashboard/mcq/v1/classes";
export default function McqBatchClasses({ batch, onClose, canCreate, canUpdate, canDelete }: { batch: McqBatchOption; onClose: () => void; canCreate: boolean; canUpdate: boolean; canDelete: boolean }) {
  const [items, setItems] = useState<BatchClass[]>([]);
  const [name, setName] = useState("");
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
    if (await run(editing ? "PATCH" : "POST", { title: name.trim(), ...(editing ? { classId: editing } : {}) })) { setName(""); setEditing(null); }
  }
  async function upload(classId: string, files: FileList | null) {
    if (!files) return;
    for (const file of Array.from(files)) {
      const form = new FormData(); form.set("batchId", batch.id); form.set("classId", classId); form.set("file", file);
      if (!(await run("POST", form))) break;
    }
  }
  return <Dialog.Root open onOpenChange={(open) => { if (!open && !busy) onClose(); }}><Dialog.Portal>
    <Dialog.Backdrop className="fixed inset-0 z-[70] bg-stone-950/50" />
    <Dialog.Popup className="fixed left-1/2 top-1/2 z-[80] flex max-h-[85vh] w-[calc(100%-2rem)] max-w-3xl -translate-x-1/2 -translate-y-1/2 flex-col rounded-xm bg-white p-4 shadow-2xl outline-none sm:p-5">
      <Dialog.Title className="text-lg font-semibold">{batch.title} · Classes and PDFs</Dialog.Title>
      <Dialog.Description className="mt-1 text-sm text-stone-600">PDFs are available to authorized dashboard users only. Each file may be up to 8 MB.</Dialog.Description>
      {(canCreate || (canUpdate && editing)) && <form className="mt-3 flex flex-wrap gap-2" onSubmit={(event) => { event.preventDefault(); void save(); }}><input aria-label="Class name" className="input min-w-0 flex-1" value={name} onChange={(event) => setName(event.target.value)} maxLength={120} placeholder="Class name" /><button disabled={busy || !name.trim()} className="primary-button" type="submit">{editing ? "Save class" : "Add class"}</button>{editing && <button className="secondary-button" type="button" onClick={() => { setEditing(null); setName(""); }}>Cancel</button>}</form>}
      <div className="mt-3 min-h-0 overflow-y-auto">
        {loading && <p role="status" className="text-sm">Loading classes…</p>}{error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        {!loading && !error && !items.length && <p className="py-4 text-sm text-stone-500">No classes yet.</p>}
        <div className="space-y-3">{items.map((item) => <section key={item.id} className="rounded-xm border border-[#eadfca] p-3"><div className="flex flex-wrap items-center gap-2"><h3 className="min-w-0 flex-1 break-words font-semibold">{item.title}</h3>{canUpdate && <button type="button" className="text-xs font-semibold text-amber-900 hover:underline" onClick={() => { setEditing(item.id); setName(item.title); }}>Edit</button>}{canDelete && <button type="button" disabled={busy || item.pdfs.length > 0} title={item.pdfs.length ? "Remove PDFs first" : "Delete class"} className="text-xs text-red-700 disabled:opacity-50" onClick={() => void (async () => { if (await confirm(`Delete class "${item.title}"?`, { confirmLabel: "Delete" })) await run("DELETE", { classId: item.id }); })()}>Delete</button>}</div>
          {item.pdfs.length ? <ul className="mt-2 divide-y divide-stone-100">{item.pdfs.map((pdf) => <li key={pdf.id} className="flex items-center gap-2 py-2 text-sm"><a className="min-w-0 flex-1 break-all text-amber-900 underline" href={`${endpoint}?${new URLSearchParams({ batchId: batch.id, classId: item.id, fileId: pdf.id })}`}>{pdf.name}</a><span className="shrink-0 text-xs text-stone-500">{Math.ceil(pdf.size / 1024)} KB</span>{canDelete && <button type="button" disabled={busy} className="text-xs text-red-700" onClick={() => void (async () => { if (await confirm(`Delete "${pdf.name}"?`, { confirmLabel: "Delete" })) await run("DELETE", { classId: item.id, fileId: pdf.id }); })()}>Delete</button>}</li>)}</ul> : <p className="mt-2 text-xs text-stone-500">No PDFs uploaded.</p>}
          {canCreate && <label className="mt-2 inline-block cursor-pointer text-xs font-semibold text-amber-900 underline">Upload PDFs<input className="sr-only" type="file" accept="application/pdf,.pdf" multiple disabled={busy} onChange={(event) => { void upload(item.id, event.target.files); event.target.value = ""; }} /></label>}
        </section>)}</div>
      </div>
      <div className="mt-4 flex items-center gap-3"><Dialog.Close disabled={busy} className="secondary-button">Close</Dialog.Close>{busy && <span role="status" className="text-sm">Saving…</span>}</div>
    </Dialog.Popup>
  </Dialog.Portal></Dialog.Root>;
}
