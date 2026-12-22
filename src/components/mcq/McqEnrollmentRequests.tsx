/*
|-----------------------------------------
| setting up batch enrollment reviews
|-----------------------------------------
*/
"use client";

import { Dialog } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { toast } from "@/components/ui/global-toast";
import { LoadingState } from "@/components/ui/loading-state";
import type { McqBatchOption } from "@/lib/dashboard/mcq-exams";

import { McqPagination } from "./mcq-ui";

type RequestItem = { userId: string; name: string; mobile?: string; amount?: number | null; email: string; status: "pending" | "approved" | "rejected"; requestedAt: string };
export default function McqEnrollmentRequests({ batch, canUpdate, onClose }: { batch: McqBatchOption; canUpdate: boolean; onClose: () => void }) {
  const [items, setItems] = useState<RequestItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const refresh = useCallback(async () => { const response = await fetch(`/api/dashboard/mcq/v1/enrollment?${new URLSearchParams({ batchId: batch.id })}`, { cache: "no-store" }); if (!response.ok) throw new Error("Could not load requests."); setItems(await response.json()); }, [batch.id]);
  useEffect(() => { let active = true; fetch(`/api/dashboard/mcq/v1/enrollment?${new URLSearchParams({ batchId: batch.id })}`, { cache: "no-store" }).then((response) => { if (!response.ok) throw new Error("Could not load requests."); return response.json(); }).then((data) => { if (active) setItems(data); }).catch((e: Error) => { if (active) setError(e.message); }).finally(() => { if (active) setLoading(false); }); return () => { active = false; }; }, [batch.id]);
  async function review(userId: string, decision: "approved" | "rejected") {
    setBusy(true);
    try { const response = await fetch("/api/dashboard/mcq/v1/enrollment", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ batchId: batch.id, userId, decision }) }); const result = await response.json(); if (!response.ok) throw new Error(result.error || "Could not review request."); await refresh(); toast.success(decision === "approved" ? "Enrollment approved." : "Enrollment request declined."); } catch (e) { toast.error(e instanceof Error ? e.message : "Could not review request."); } finally { setBusy(false); }
  }
  const currentPage = Math.min(page, Math.max(1, Math.ceil(items.length / 10)));
  return <Dialog.Root open onOpenChange={(open) => { if (!open && !busy) onClose(); }}><Dialog.Portal><Dialog.Backdrop className="fixed inset-0 z-[70] bg-stone-950/50 backdrop-blur-sm" /><Dialog.Popup className="fixed left-1/2 top-1/2 z-[80] flex max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-3xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-xm border border-[#eadfca] bg-white shadow-2xl outline-none"><div className="flex items-center justify-between gap-3 border-b border-[#eadfca] bg-[#fbf3e6] px-5 py-4"><div><Dialog.Title className="text-lg font-semibold">{batch.title} · Enrollment requests</Dialog.Title><Dialog.Description className="mt-1 text-sm text-stone-600">Review requests before granting access to this batch.</Dialog.Description></div><Dialog.Close aria-label="Close enrollment requests" disabled={busy} className="rounded-xm p-2 hover:bg-white"><X className="size-5" /></Dialog.Close></div><div className="min-h-0 overflow-auto p-5">{loading && <p role="status">Loading requests…</p>}{error && <p role="alert" className="text-red-700">{error}</p>}{!loading && !error && !items.length && <p className="text-sm text-stone-500">No enrollment requests yet.</p>}<div className="space-y-3">{items.slice((currentPage - 1) * 10, currentPage * 10).map((item) => <article key={item.userId} className="rounded-xm border border-[#eadfca] p-4"><div className="flex flex-wrap items-start justify-between gap-2"><div><h3 className="font-semibold">{item.name}</h3><p className="break-all text-sm text-stone-600">{item.email}</p><p className="mt-1 break-all text-sm text-stone-600">Mobile: {item.mobile || "Not provided"}</p><p className="mt-1 text-sm text-stone-600">Amount: {item.amount == null ? "Not provided" : `৳${item.amount.toLocaleString("en-BD")}`}</p><p className="mt-1 text-xs text-stone-500">Requested {new Date(item.requestedAt).toLocaleDateString()}</p></div><span className="rounded-xm bg-amber-50 px-2 py-1 text-xs font-semibold capitalize text-amber-900">{item.status}</span></div>{canUpdate && item.status === "pending" && <div className="mt-3 flex gap-2"><button disabled={busy} type="button" className="primary-button" onClick={() => void review(item.userId, "approved")}>Approve</button><button disabled={busy} type="button" className="secondary-button" onClick={() => void review(item.userId, "rejected")}>Decline</button></div>}</article>)}</div><McqPagination page={currentPage} pageSize={10} total={items.length} onChange={setPage} /></div></Dialog.Popup>
        {(loading || busy) && <LoadingState label={loading ? "Loading requests" : "Updating request"} overlay />}</Dialog.Portal></Dialog.Root>;
}
