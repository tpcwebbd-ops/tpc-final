/*
|-----------------------------------------
| setting up student billing and legacy reconciliation for the App
| @author: Codex
|-----------------------------------------
*/
"use client";

import { Dialog } from "@base-ui/react/dialog";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { authClient } from "@/app/api/lib/auth-client";
import { useConfirmDelete } from "@/components/confirm-delete-provider";
import { McqPagination } from "@/components/mcq/mcq-ui";
import { LoadingState } from "@/components/ui/loading-state";
import { billingToday, paymentMethods, type BatchBill, type StudentBatchBill, type StudentBillingRow } from "@/lib/dashboard/billing";
import { billingPage, billingViewSummary, filterBillingStudents, type BillingStatusFilter } from "@/lib/dashboard/billing-view";
import { billingSidebar, dashboardCan } from "@/lib/dashboard/permissions";
import { useDashboardPermissions } from "@/lib/dashboard/use-dashboard-permissions";

import { taka } from "./billing-dialog";
import { downloadBillingReport } from "./report";
import { downloadStudentBillingReport } from "./student-report";

const api = "/api/dashboard/billing-and-report/v1/students";
type Payment = StudentBillingRow["payments"][number];
type Editor = { bill: StudentBatchBill; student: StudentBillingRow; payment?: Payment };
export default function BillingAndReportPage() {
  const { data: session } = authClient.useSession();
  const permissions = useDashboardPermissions(billingSidebar.url);
  const access = permissions.data?.navigationAccess;
  const canRead = dashboardCan(access, billingSidebar.url, "read");
  const canCreate = dashboardCan(access, billingSidebar.url, "create");
  const canUpdate = dashboardCan(access, billingSidebar.url, "update");
  const canDelete = dashboardCan(access, billingSidebar.url, "delete");
  const [items, setItems] = useState<StudentBatchBill[] | null>(null);
  const [selected, setSelected] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<BillingStatusFilter>("all");
  const [pageSize, setPageSize] = useState(10);
  const [batchPage, setBatchPage] = useState(1);
  const [studentPages, setStudentPages] = useState<Record<string, number>>({});
  const [legacyPages, setLegacyPages] = useState<Record<string, number>>({});
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [editor, setEditor] = useState<Editor | null>(null);
  const [assignments, setAssignments] = useState<Record<string, string>>({});
  const confirm = useConfirmDelete();
  const refresh = useCallback(async () => {
    const response = await fetch(api, { cache: "no-store" });
    if (!response.ok) throw new Error("Could not load billing.");
    const data = await response.json(); setItems(data.items); setError("");
  }, []);
  useEffect(() => {
    if (!session?.user.id || !canRead) return;
    let active = true;
    fetch(api, { cache: "no-store" }).then((response) => { if (!response.ok) throw new Error("Could not load billing."); return response.json(); })
      .then((data) => { if (active) setItems(data.items); }).catch((e: Error) => { if (active) setError(e.message); });
    return () => { active = false; };
  }, [session?.user.id, canRead]);
  async function mutate(bill: StudentBatchBill, method: "POST" | "PATCH" | "DELETE", payload: Record<string, unknown>) {
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch(api, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ batchId: bill.id, version: bill.version, ...payload }) });
      const data = await response.json();
      if (!response.ok) { if (response.status === 409) await refresh(); throw new Error(data.error || "Could not save billing."); }
      setItems((previous) => previous?.map((item) => item.id === bill.id ? data.item : item) ?? previous);
      try { await refresh(); setNotice("Billing updated."); }
      catch { setNotice("Payment was saved, but the full list could not be refreshed. Use Refresh before making another change."); }
      return true;
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save billing."); return false; }
    finally { setBusy(false); }
  }
  if (permissions.isSessionPending || permissions.isLoading) return <LoadingState label="Loading billing" />;
  if (!session || !canRead) return <p className="p-6" role="alert">Admin access with billing read permission is required.</p>;
  if (!items && !error) return <LoadingState label="Loading student billing" />;
  if (!items) return <div className="p-6"><p role="alert">{error}</p><button className="secondary-button" onClick={() => void refresh().catch((e: Error) => setError(e.message))}>Retry</button></div>;
  const bills = selected ? items.filter((bill) => bill.id === selected) : items;
  const totals = billingViewSummary(bills);
  const matchingBills = search.trim() || status !== "all" ? bills.filter((bill) => filterBillingStudents(bill.students, search, status).length > 0) : bills;
  const visibleBatches = billingPage(matchingBills, batchPage, 10);
  const totalTaka = (value: bigint) => `৳${value.toLocaleString("en-BD")}`;
  async function legacyExport() {
    try {
      const response = await fetch("/api/dashboard/billing-and-report/v1", { cache: "no-store" });
      if (!response.ok) throw new Error("Could not load the legacy report.");
      const result: { items: BatchBill[] } = await response.json();
      await downloadBillingReport(selected ? result.items.filter((item) => item.id === selected) : result.items);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not export legacy report."); }
  }
  return <main className="mx-auto max-w-7xl space-y-5 px-4 py-6 text-sm text-stone-800 sm:px-6">
    <header className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-xl font-semibold">Student Billing and Report</h1><p className="mt-1 text-stone-600">Participants are identified from attempts made through batch links. Batch fees apply per student.</p></div><div className="flex gap-2"><Link href="/dashboard/assessment/batch" className="secondary-button">Assessment batches</Link><button className="secondary-button" disabled={busy} onClick={() => void refresh().catch((e: Error) => setError(e.message))}>Refresh</button></div></header>
    {error && <p role="alert" className="rounded-sm bg-red-50 p-3 text-red-800">{error}</p>}{notice && <p role="status" className="rounded-sm bg-emerald-50 p-3 text-emerald-900">{notice}</p>}
    <section className="rounded-sm border border-[#eadfca] bg-white p-4"><div className="flex flex-wrap gap-3"><label className="w-full max-w-sm font-medium">Batch<select className="input mt-1" value={selected} onChange={(e) => { setSelected(e.target.value); setBatchPage(1); setStudentPages({}); }}><option value="">All batches</option>{items.map((b) => <option value={b.id} key={b.id}>{b.title}</option>)}</select></label><button className="secondary-button self-end" onClick={() => void downloadStudentBillingReport(bills).catch(() => setError("Could not export the student report."))}>Download student report</button><button className="secondary-button self-end" onClick={() => void legacyExport()}>Download legacy batch report</button></div>
      <dl className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-5"><div className="rounded-sm bg-stone-50 p-3"><dt>Participant entries</dt><dd className="text-lg font-semibold">{totals.participants}</dd></div><div className="rounded-sm bg-stone-50 p-3"><dt>Known student IDs</dt><dd className="text-lg font-semibold">{totals.identifiedStudents}</dd></div><div className="rounded-sm bg-stone-50 p-3"><dt>Known fees</dt><dd className="text-lg font-semibold">{totalTaka(totals.fees)}</dd></div><div className="rounded-sm bg-emerald-50 p-3"><dt>Active paid</dt><dd className="text-lg font-semibold">{totalTaka(totals.paid)}</dd></div><div className="rounded-sm bg-amber-50 p-3"><dt>Known due</dt><dd className="text-lg font-semibold">{totalTaka(totals.due)}</dd></div></dl>
      <p className="mt-2 text-xs text-stone-600">Participant entries count each batch separately. Known student IDs are distinct across selected batches; {totals.unidentified} legacy entries lack a stable ID. There is no enrollment roster, so these are not enrollment counts.</p>
      {totals.missingFees > 0 && <p className="mt-2 text-xs text-amber-900">{totals.missingFees} student balances have no batch fee set and are excluded from known due.</p>}
      {totals.inactive > 0 && <p className="mt-2 text-xs text-amber-900">{totals.inactive} inactive billing identities are excluded from totals until reviewed below.</p>}
      <p className="mt-2 text-xs text-stone-500">Unassigned legacy payments are excluded from student totals. Legacy export contains the original batch-level records; it is not the student balance report.</p>
    </section>
    <div className="flex flex-wrap items-end gap-3 rounded-sm border border-[#eadfca] bg-white p-3">
      <label className="min-w-48 flex-1">Search student<input className="input mt-1" value={search} onChange={(event) => { setSearch(event.target.value); setBatchPage(1); setStudentPages({}); }} placeholder="Name, mobile, or student ID" /></label>
      <label>Balance filter<select className="input mt-1" value={status} onChange={(event) => { setStatus(event.target.value as BillingStatusFilter); setBatchPage(1); setStudentPages({}); }}><option value="all">All</option><option value="due">Due</option><option value="paid">Paid</option><option value="credit">Credit</option><option value="unknown">Fee not set</option><option value="review">Identity review</option></select></label>
      <label>Students per page<select className="input mt-1" value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setStudentPages({}); }}><option>10</option><option>25</option><option>50</option><option>100</option></select></label>
      <p className="basis-full text-xs text-stone-500">Summaries and exports use all records in the selected batch scope; search and balance filters affect the displayed batches and student lists only.</p>
    </div>
    {matchingBills.length === 0 && <p className="text-sm text-stone-500">No batches match the student filters.</p>}
    {visibleBatches.items.map((bill) => {
      const batchTotals = billingViewSummary([bill]);
      const filtered = filterBillingStudents(bill.students, search, status);
      const studentPage = billingPage(filtered, studentPages[bill.id] ?? 1, pageSize);
      const legacyPage = billingPage(bill.unassigned, legacyPages[bill.id] ?? 1, 10);
      return <section key={bill.id} className="space-y-3 rounded-sm border border-[#eadfca] bg-white p-4"><div className="flex flex-wrap justify-between gap-2"><h2 className="text-lg font-semibold">{bill.title}</h2><span>Fee per student: <strong>{bill.fee === null ? "Not set" : taka(bill.fee)}</strong></span></div>
      <dl className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4"><div className="bg-stone-50 p-2"><dt>Recorded participants</dt><dd className="mt-1 font-semibold">{batchTotals.participants}</dd></div><div className="bg-stone-50 p-2"><dt>Known fees</dt><dd className="mt-1 font-semibold">{totalTaka(batchTotals.fees)}</dd></div><div className="bg-emerald-50 p-2"><dt>Active collection</dt><dd className="mt-1 font-semibold">{totalTaka(batchTotals.paid)}</dd></div><div className="bg-amber-50 p-2"><dt>Known due</dt><dd className="mt-1 font-semibold">{totalTaka(batchTotals.due)}</dd></div></dl>
      {batchTotals.missingFees > 0 && <p className="text-xs text-amber-900">{batchTotals.missingFees} participant fees are not set.</p>}
      <p className="text-xs text-stone-500">Set the per-student fee on the Assessment batch page. A credit is shown when active payments exceed the current fee.</p>
      {!bill.students.length && <p className="text-stone-500">No batch participants yet.</p>}
      <div className="space-y-2">{studentPage.items.map((student) => <details key={student.id} className="rounded-sm border border-stone-200 p-3"><summary className="cursor-pointer"><span className="font-semibold">{student.name}</span> · {student.mobile} {student.id.startsWith("legacy:") ? "· Identity review needed" : `· ID ${student.id}`} {!student.current && "· No longer in current participant list"}</summary><div className="mt-2 flex flex-wrap gap-x-4 gap-y-1"><span>Fee: {student.fee === null ? "Not set" : taka(student.fee)}</span><span>Paid: {taka(student.paid)}</span><span>Due: {student.due === null ? "Unknown" : taka(student.due)}</span>{student.credit > 0 && <span>Credit: {taka(student.credit)}</span>}</div>
        {!student.current && canUpdate && <div className="mt-2 flex flex-wrap items-center gap-2 text-xs"><span>Review inactive identity:</span><select aria-label={`Transfer payments for ${student.name}`} className="input max-w-64" value={assignments[`transfer:${student.id}`] ?? ""} onChange={(e) => setAssignments({ ...assignments, [`transfer:${student.id}`]: e.target.value })}><option value="">Select verified current student</option>{bill.students.filter((s) => s.current && !s.id.startsWith("legacy:")).map((s) => <option key={s.id} value={s.id}>{s.name} · {s.mobile} · {s.id}</option>)}</select><button className="secondary-button" disabled={busy || !assignments[`transfer:${student.id}`]} onClick={() => void (async () => { if (await confirm("Transfer all payments and Trash entries from this inactive identity to the selected student?", { confirmLabel: "Transfer" })) await mutate(bill, "PATCH", { action: "transfer", fromStudentId: student.id, studentId: assignments[`transfer:${student.id}`] }); })()}>Transfer records</button></div>}
        {canCreate && student.current && !student.id.startsWith("legacy:") && <button disabled={busy || student.fee === null} className="secondary-button mt-2" onClick={() => setEditor({ bill, student })}>Add payment</button>}
        <h3 className="mt-3 font-semibold">Payment history</h3>{student.payments.filter((p) => !p.trashedAt).length === 0 && <p className="text-xs text-stone-500">No active payments.</p>}
        {student.payments.filter((p) => !p.trashedAt).map((payment) => <div key={payment.id} className="mt-2 flex flex-wrap items-center gap-2 border-t border-stone-100 pt-2"><span className="min-w-0 flex-1 break-words">{payment.paidOn} · {taka(payment.amount)} · {payment.method}{payment.legacy ? " · Legacy" : ""}{payment.payer ? ` · ${payment.payer}` : ""}{payment.note ? ` · ${payment.note}` : ""}</span>{canUpdate && <button className="secondary-button" disabled={busy} onClick={() => setEditor({ bill, student, payment })}>Edit</button>}{payment.legacy && canUpdate && <button className="secondary-button" disabled={busy} onClick={() => void (async () => { if (await confirm("Return this legacy payment to the review list?", { confirmLabel: "Return to review" })) await mutate(bill, "PATCH", { action: "unassign", studentId: student.id, paymentId: payment.id }); })()}>Review</button>}{canDelete && <button className="secondary-button text-red-700" disabled={busy} onClick={() => void (async () => { if (await confirm("Move this payment to Trash?", { confirmLabel: "Move to Trash" })) await mutate(bill, "DELETE", { studentId: student.id, paymentId: payment.id }); })()}>Trash</button>}</div>)}
        <details className="mt-3"><summary className="cursor-pointer text-xs font-semibold">Trash ({student.payments.filter((p) => p.trashedAt).length})</summary>{student.payments.filter((p) => p.trashedAt).map((payment) => <div key={payment.id} className="mt-2 flex flex-wrap items-center gap-2 text-xs"><span className="flex-1">{payment.paidOn} · {taka(payment.amount)} · {payment.method}</span>{canUpdate && <button disabled={busy} className="secondary-button" onClick={() => void mutate(bill, "PATCH", { action: "restore", studentId: student.id, paymentId: payment.id })}>Restore</button>}</div>)}</details>
      </details>)}</div>
      {filtered.length === 0 && bill.students.length > 0 && <p className="text-xs text-stone-500">No students match these filters.</p>}
      <McqPagination page={studentPage.page} pageSize={pageSize} total={filtered.length} onChange={(page) => setStudentPages((current) => ({ ...current, [bill.id]: page }))} />
      <details className="rounded-sm bg-amber-50 p-3"><summary className="cursor-pointer font-semibold">Legacy payments awaiting review ({bill.unassigned.length})</summary><p className="mt-1 text-xs">Original batch fee: {bill.legacyFee === null ? "No saved legacy fee" : taka(bill.legacyFee)}. No payment is assigned based on payer name. Select a verified participant to reconcile it.</p>{legacyPage.items.map((p) => <div key={p.id} className="mt-2 flex flex-wrap items-center gap-2 border-t border-amber-100 pt-2"><span className="min-w-0 flex-1 break-words">{p.paidOn} · {taka(p.amount)} · {p.method} · {p.payer || "No payer name"}{p.trashedAt ? " · In Trash" : ""}{p.note ? ` · ${p.note}` : ""}</span>{canUpdate && <><select aria-label={`Student for legacy payment ${p.id}`} className="input max-w-64" value={assignments[p.id] ?? ""} onChange={(e) => setAssignments({ ...assignments, [p.id]: e.target.value })}><option value="">Select verified student</option>{bill.students.filter((s) => s.current && !s.id.startsWith("legacy:")).map((s) => <option value={s.id} key={s.id}>{s.name} · {s.mobile} · {s.id}</option>)}</select><button className="secondary-button" disabled={busy || !assignments[p.id]} onClick={() => void (async () => { if (await confirm("Assign this legacy payment to the selected student?", { confirmLabel: "Assign" })) await mutate(bill, "PATCH", { action: "assign", studentId: assignments[p.id], paymentId: p.id }); })()}>Assign</button></>}</div>)}<McqPagination page={legacyPage.page} pageSize={10} total={bill.unassigned.length} onChange={(page) => setLegacyPages((current) => ({ ...current, [bill.id]: page }))} /></details>
    </section>; })}
    <McqPagination page={visibleBatches.page} pageSize={10} total={matchingBills.length} onChange={setBatchPage} />
    {editor && <PaymentDialog editor={editor} busy={busy} close={() => setEditor(null)} save={async (payload) => { const done = await mutate(editor.bill, editor.payment ? "PATCH" : "POST", { ...payload, studentId: editor.student.id, ...(editor.payment ? { action: "edit", paymentId: editor.payment.id } : {}) }); if (done) setEditor(null); }} />}
  </main>;
}
function PaymentDialog({ editor, busy, close, save }: { editor: Editor; busy: boolean; close: () => void; save: (payload: Record<string, unknown>) => Promise<void> }) {
  const [amount, setAmount] = useState(editor.payment?.amount.toString() ?? "");
  const [paidOn, setPaidOn] = useState(editor.payment?.paidOn ?? billingToday());
  const [method, setMethod] = useState<string>(editor.payment?.method ?? "Cash");
  const [payer, setPayer] = useState(editor.payment?.payer ?? "");
  const [note, setNote] = useState(editor.payment?.note ?? "");
  return <Dialog.Root open onOpenChange={(open) => { if (!open && !busy) close(); }}><Dialog.Portal><Dialog.Backdrop className="fixed inset-0 z-[70] bg-stone-950/50" /><Dialog.Popup className="fixed left-1/2 top-1/2 z-[80] max-h-[90vh] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-sm bg-white p-5 shadow-xl"><Dialog.Title className="font-semibold">{editor.payment ? "Edit payment" : "Add payment"} · {editor.student.name}</Dialog.Title><Dialog.Description className="mt-1 text-xs text-stone-600">{editor.bill.title} · {editor.student.mobile}</Dialog.Description><form className="mt-4 space-y-3" onSubmit={(e) => { e.preventDefault(); void save({ amount: Number(amount), paidOn, method, payer, note }); }}><label className="block">Amount (৳)<input required type="number" min="1" max="999999999" step="1" className="input mt-1" value={amount} onChange={(e) => setAmount(e.target.value)} /></label><label className="block">Payment date<input required type="date" max={billingToday()} className="input mt-1" value={paidOn} onChange={(e) => setPaidOn(e.target.value)} /></label><label className="block">Method<select className="input mt-1" value={method} onChange={(e) => setMethod(e.target.value)}>{paymentMethods.map((item) => <option key={item}>{item}</option>)}</select></label><label className="block">Payer<input className="input mt-1" maxLength={120} value={payer} onChange={(e) => setPayer(e.target.value)} /></label><label className="block">Note<input className="input mt-1" maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} /></label><div className="flex gap-2"><button disabled={busy} className="primary-button">Save</button><button type="button" disabled={busy} onClick={close} className="secondary-button">Cancel</button></div></form></Dialog.Popup></Dialog.Portal></Dialog.Root>;
}
