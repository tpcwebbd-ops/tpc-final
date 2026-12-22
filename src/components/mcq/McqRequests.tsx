/*
|-----------------------------------------
| setting up all batch enrollment requests
| @author: Codex
|-----------------------------------------
*/
"use client";

import { AlertDialog } from "@base-ui/react/alert-dialog";
import { RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";

import { toast } from "@/components/ui/global-toast";
import { LoadingState } from "@/components/ui/loading-state";

import { McqPagination } from "./mcq-ui";

type RequestStatus = "pending" | "approved" | "rejected";
type RequestItem = { batchId: string; batchTitle: string; userId: string; name: string; mobile?: string; amount?: number | null; email: string; status: RequestStatus; requestedAt: string; reviewedAt?: string };
type RequestsPage = { items: RequestItem[]; total: number; page: number; pageSize: number };
const endpoint = "/api/dashboard/mcq/v1/enrollment";
const dateFormat = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dhaka", year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
const formatDate = (value: string) => Number.isFinite(Date.parse(value)) ? dateFormat.format(new Date(value)) : "—";

export default function McqRequests({ canUpdate }: { canUpdate: boolean }) {
  const [status, setStatus] = useState<"" | RequestStatus>("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<RequestsPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirmation, setConfirmation] = useState<{ item: RequestItem; decision: "approved" | "rejected" } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ all: "true", page: String(page), pageSize: String(pageSize), status });
    fetch(`${endpoint}?${params}`, { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const data = await response.json().catch(() => null);
        if (!response.ok) throw new Error(data?.error || "Could not load requests.");
        return data as RequestsPage;
      })
      .then((data) => { if (!controller.signal.aborted) { setResult(data); setError(""); setLoading(false); } })
      .catch((cause: unknown) => { if (!controller.signal.aborted) { setError(cause instanceof Error ? cause.message : "Could not load requests."); setResult(null); setLoading(false); } });
    return () => controller.abort();
  }, [page, pageSize, status, revision]);

  function refresh() { setLoading(true); setRevision((value) => value + 1); }
  async function review(item: RequestItem, decision: "approved" | "rejected") {
    if (busy) return;
    setBusy(true);
    try {
      const response = await fetch(endpoint, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ batchId: item.batchId, userId: item.userId, decision }) });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error || "Could not review request.");
      toast.success(decision === "approved" ? "Enrollment approved." : "Enrollment request declined.");
      if (status && result?.items.length === 1 && page > 1) { setLoading(true); setPage(page - 1); }
      else refresh();
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Could not review request.");
      refresh();
    } finally { setBusy(false); }
  }

  return <section className="space-y-4">
    {(loading || busy) && <LoadingState label={busy ? "Updating request" : "Loading requests"} overlay />}
    <div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-xl font-semibold text-stone-900">Enrollment requests</h2><p className="mt-1 text-sm text-stone-600">Requests from all batches. Times are shown in Bangladesh time.</p></div><button type="button" className="secondary-button" disabled={loading || busy} onClick={refresh}><RefreshCw className="size-4" aria-hidden="true" /> Refresh</button></div>
    <div className="flex flex-wrap gap-3 rounded-xm border border-[#eadfca] bg-[#fffaf3] p-3">
      <label className="text-sm font-medium text-stone-700">Status<select className="input mt-1" value={status} onChange={(event) => { setLoading(true); setStatus(event.target.value as "" | RequestStatus); setPage(1); }}><option value="">All requests</option><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Declined</option></select></label>
      <label className="text-sm font-medium text-stone-700">Rows per page<select className="input mt-1" value={pageSize} onChange={(event) => { setLoading(true); setPageSize(Number(event.target.value)); setPage(1); }}>{[10, 25, 50, 100].map((size) => <option key={size} value={size}>{size}</option>)}</select></label>
    </div>
    {error && <div role="alert" className="rounded-xm bg-red-50 p-4 text-sm text-red-700">{error} <button className="font-semibold underline" type="button" onClick={refresh}>Try again</button></div>}
    {result && !result.items.length && <p className="rounded-xm border border-dashed border-[#dfcfb3] p-6 text-center text-sm text-stone-500">No requests found.</p>}
    <div className="space-y-3">{result?.items.map((item) => <article key={`${item.batchId}:${item.userId}`} className="rounded-xm border border-[#eadfca] bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><h3 className="break-words font-semibold text-stone-900">{item.name || "Unnamed student"}</h3><p className="break-all text-sm text-stone-600">{item.email}</p><p className="mt-1 break-all text-sm text-stone-600">Mobile: {item.mobile || "Not provided"}</p><p className="mt-1 text-sm text-stone-600">Amount: {item.amount == null ? "Not provided" : `৳${item.amount.toLocaleString("en-BD")}`}</p><p className="mt-2 text-sm font-medium text-amber-900">{item.batchTitle}</p><p className="mt-1 text-xs text-stone-500">Requested {formatDate(item.requestedAt)}{item.reviewedAt && ` · Reviewed ${formatDate(item.reviewedAt)}`}</p></div><span className={`rounded-xm px-2.5 py-1 text-xs font-semibold ${item.status === "approved" ? "bg-emerald-100 text-emerald-800" : item.status === "rejected" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-900"}`}>{item.status === "rejected" ? "Declined" : item.status === "approved" ? "Approved" : "Pending"}</span></div>
      {canUpdate && item.status === "pending" && <div className="mt-3 flex flex-wrap gap-2"><button type="button" disabled={busy} className="primary-button" onClick={() => setConfirmation({ item, decision: "approved" })}>Approve</button><button type="button" disabled={busy} className="secondary-button" onClick={() => setConfirmation({ item, decision: "rejected" })}>Decline</button></div>}
    </article>)}</div>
    {result && <McqPagination page={page} pageSize={pageSize} total={result.total} onChange={(value) => { setLoading(true); setPage(value); }} />}
    <AlertDialog.Root open={Boolean(confirmation)} onOpenChange={(open) => { if (!open && !busy) setConfirmation(null); }}>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className="fixed inset-0 z-[90] bg-stone-950/50 backdrop-blur-sm" />
        <AlertDialog.Popup className="fixed left-1/2 top-1/2 z-[100] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xm border border-[#eadfca] bg-white p-5 shadow-2xl outline-none">
          <AlertDialog.Title className="text-lg font-semibold text-stone-900">{confirmation?.decision === "approved" ? "Approve enrollment?" : "Decline enrollment?"}</AlertDialog.Title>
          <AlertDialog.Description className="mt-2 break-words text-sm text-stone-600">
            {confirmation?.decision === "approved" ? "Approve" : "Decline"} the request from <strong>{confirmation?.item.name || "this student"}</strong> for <strong>{confirmation?.item.batchTitle}</strong>? {confirmation?.decision === "approved" ? "The student will gain access to this batch." : "The student can send another request later."}
          </AlertDialog.Description>
          <div className="mt-5 flex flex-wrap justify-end gap-2">
            <AlertDialog.Close className="secondary-button" disabled={busy}>Cancel</AlertDialog.Close>
            <button className={confirmation?.decision === "approved" ? "primary-button" : "cursor-pointer rounded-xm border border-red-200 bg-red-50 px-3 py-2 text-sm font-semibold text-red-800 transition hover:bg-red-100 disabled:opacity-50"} disabled={busy} onClick={() => { if (!confirmation || busy) return; const { item, decision } = confirmation; setConfirmation(null); void review(item, decision); }} type="button">{confirmation?.decision === "approved" ? "Confirm approval" : "Confirm decline"}</button>
          </div>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  </section>;
}
