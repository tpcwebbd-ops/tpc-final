/*
|-----------------------------------------
| setting up page.tsx for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
| @copyright: Toufiquer, 21 December, 2026
|-----------------------------------------
*/

"use client";

import { ArrowUpRight, ChevronDown, Download, History, Pencil, Plus, ReceiptText, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { authClient } from "@/app/api/lib/auth-client";
import { LoadingState } from "@/components/ui/loading-state";
import { balance, billingTotals, defaultCourseFee, type BatchBill } from "@/lib/dashboard/billing";
import { billingSidebar, dashboardCan } from "@/lib/dashboard/permissions";
import { useDashboardPermissions } from "@/lib/dashboard/use-dashboard-permissions";
import { billingError, useGetBatchBillsQuery } from "@/redux/features/dashboard/billing/billingSlice";

import { BillingDialog, taka, type Editor } from "./billing-dialog";
import { downloadBillingReport } from "./report";

const batchPath = "/dashboard/quiz/batch";

export default function BillingAndReportPage() {
  const { data: session } = authClient.useSession();
  const permissions = useDashboardPermissions(billingSidebar.url);
  const access = permissions.data?.navigationAccess;
  const canRead = dashboardCan(access, billingSidebar.url, "read");
  const canCreate = dashboardCan(access, billingSidebar.url, "create");
  const canUpdate = dashboardCan(access, billingSidebar.url, "update");
  const { currentData, error, isLoading, isFetching, refetch } = useGetBatchBillsQuery(session?.user.id ?? "", {
    skip: !session || !canRead,
    refetchOnMountOrArgChange: true,
    refetchOnFocus: true,
  });
  const [selected, select] = useState("");
  const [expanded, expand] = useState("");
  const [editor, edit] = useState<Editor | null>(null);
  const [notice, notify] = useState("");
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState(false);

  if (permissions.isSessionPending || permissions.isLoading || isLoading)
    return <LoadingState label="Loading batch billing" />;
  if (!canRead || !session)
    return (
      <p className="p-6 text-sm" role="alert">
        {permissions.isError ? "Could not load billing permissions." : "Admin access is required for billing."}
      </p>
    );
  if (error || !currentData)
    return (
      <div className="space-y-3 p-6 text-sm">
        <p role="alert">{billingError(error)}</p>
        <button className="secondary-button" type="button" onClick={() => void refetch()}>
          Retry
        </button>
      </div>
    );

  const { items } = currentData;
  const bills = selected ? items.filter((bill) => bill.id === selected) : items;
  const total = billingTotals(bills);

  async function generate() {
    setExporting(true);
    setExportError(false);
    try {
      await downloadBillingReport(bills);
    } catch {
      setExportError(true);
    } finally {
      setExporting(false);
    }
  }

  return (
    <main className="mx-auto max-w-7xl space-y-5 px-4 py-6 text-sm text-stone-800 sm:px-6 lg:px-10">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-semibold text-stone-900">
            <ReceiptText size={21} className="text-amber-700" /> Billing and Report
          </h1>
          <p className="mt-1 text-stone-600">
            Each quiz batch starts with a {taka(defaultCourseFee)} course fee.
            {canUpdate && " Use the pencil beside a fee to change it."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {permissions.canEnter(batchPath) && (
            <Link className="secondary-button" href={batchPath}>
              Quiz batches <ArrowUpRight size={14} />
            </Link>
          )}
          <button
            type="button"
            className="secondary-button"
            disabled={isFetching}
            onClick={() => {
              notify("");
              void refetch();
            }}
          >
            <RefreshCw size={14} className={isFetching ? "animate-spin" : ""} /> Refresh
          </button>
        </div>
      </header>

      {items.length === 0 ? (
        <p className="rounded-md border border-[#eadfca] bg-white p-6">
          No quiz batches yet. Create a batch in Quiz to start billing.
        </p>
      ) : (
        <>
          <section
            className="rounded-md border border-[#eadfca] bg-white p-4 shadow-sm sm:p-5"
            aria-label="Billing summary"
          >
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <label className="w-full max-w-sm font-medium">
                Batch
                <select
                  className="input mt-1"
                  value={selected}
                  onChange={(event) => {
                    select(event.target.value);
                    expand(event.target.value);
                    notify("");
                    setExportError(false);
                  }}
                >
                  <option value="">All batches ({items.length})</option>
                  {items.map((bill) => (
                    <option key={bill.id} value={bill.id}>
                      {bill.title}
                      {bill.shortCode && ` · ${bill.shortCode}`}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                className="inline-flex items-center gap-2 rounded-sm bg-emerald-800 px-4 py-2.5 font-medium text-white hover:bg-emerald-900 disabled:opacity-60"
                disabled={isFetching || exporting || !bills.length}
                onClick={generate}
              >
                <Download size={16} />
                {exporting ? "Generating…" : "Download Excel report"}
              </button>
            </div>
            {exportError && (
              <p role="alert" className="mb-3 text-red-700">
                Could not generate the report. Try again.
              </p>
            )}
            <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {[
                ["Course fees", taka(total.fee), "bg-stone-50 text-stone-900"],
                ["Total paid", taka(total.paid), "bg-emerald-50 text-emerald-900"],
                ["Total due", taka(total.due), "bg-amber-50 text-amber-900"],
                ["Installments", String(total.count), "bg-stone-50 text-stone-900"],
              ].map(([label, value, tone]) => (
                <div key={label} className={`rounded-sm p-3 sm:p-4 ${tone}`}>
                  <dt className="text-xs font-medium">{label}</dt>
                  <dd className="mt-1 wrap-anywhere text-lg font-semibold tabular-nums sm:text-xl">{value}</dd>
                </div>
              ))}
            </dl>
          </section>
          {notice && (
            <p role="status" className="rounded-sm bg-emerald-50 p-3 text-emerald-900">
              {notice}
            </p>
          )}
          <section className="space-y-3" aria-label="Batch balances" aria-busy={isFetching}>
            <h2 className="text-base font-semibold">Batch balances</h2>
            {bills.map((bill) => (
              <BatchRow
                key={bill.id}
                bill={bill}
                open={expanded === bill.id}
                toggle={() => expand(expanded === bill.id ? "" : bill.id)}
                canCreate={canCreate && !isFetching}
                canUpdate={canUpdate && !isFetching}
                edit={edit}
              />
            ))}
          </section>
        </>
      )}
      {editor && (
        <BillingDialog
          editor={editor}
          close={() => edit(null)}
          saved={(message) => {
            notify(message);
            expand(editor.bill.id);
            edit(null);
          }}
        />
      )}
    </main>
  );
}

function BatchRow({
  bill,
  open,
  toggle,
  canUpdate,
  canCreate,
  edit,
}: {
  bill: BatchBill;
  open: boolean;
  toggle: () => void;
  canUpdate: boolean;
  canCreate: boolean;
  edit: (editor: Editor) => void;
}) {
  const { paid, due, fee, status } = balance(bill);
  const tone =
    due === 0 ? "bg-emerald-50 text-emerald-800" : paid ? "bg-amber-100 text-amber-900" : "bg-stone-100 text-stone-700";
  return (
    <article className="rounded-md border border-[#eadfca] bg-white shadow-sm">
      <div className="grid items-center gap-4 p-4 sm:p-5 xl:grid-cols-[1fr_1.3fr_auto]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="wrap-anywhere text-base font-semibold">{bill.title}</h3>
            <span className={`rounded-sm px-2 py-1 text-xs font-medium ${tone}`}>{status}</span>
          </div>
          <div className="mt-2 flex items-center gap-3 text-xs text-stone-500">
            {bill.shortCode && <span>{bill.shortCode}</span>}
            <div className="h-1.5 max-w-40 flex-1 overflow-hidden rounded-full bg-stone-100">
              <div className="h-full rounded-full bg-emerald-600" style={{ width: `${(100 * paid) / fee}%` }} />
            </div>
            <span>{Math.floor((100 * paid) / fee)}% paid</span>
          </div>
        </div>
        <dl className="grid grid-cols-3 gap-2 wrap-anywhere text-xs text-stone-500">
          <div>
            <dt>Course fee</dt>
            <dd className="mt-1 flex flex-wrap items-center gap-1 text-sm font-semibold text-stone-900">
              {taka(fee)}
              {canUpdate && (
                <button
                  type="button"
                  className="p-1 text-stone-500 hover:text-amber-800"
                  aria-label={`Edit course fee for ${bill.title}`}
                  title="Edit course fee"
                  onClick={() => edit({ bill, entry: "fee" })}
                >
                  <Pencil size={14} />
                </button>
              )}
            </dd>
          </div>
          <div>
            <dt>Paid</dt>
            <dd className="mt-1 text-sm font-semibold text-emerald-800">{taka(paid)}</dd>
          </div>
          <div>
            <dt>Due</dt>
            <dd className="mt-1 text-sm font-semibold text-amber-800">{taka(due)}</dd>
          </div>
        </dl>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className="secondary-button" onClick={toggle} aria-expanded={open}>
            <History size={14} /> History ({bill.payments.length}){" "}
            <ChevronDown size={14} className={open ? "rotate-180" : ""} />
          </button>
          {canCreate && due > 0 && (
            <button type="button" className="primary-button" onClick={() => edit({ bill, entry: "new" })}>
              <Plus size={14} /> Add payment
            </button>
          )}
        </div>
      </div>
      {open && (
        <div className="border-t border-stone-100 bg-[#fffdfa] px-4 sm:px-5">
          {!bill.payments.length ? (
            <p className="py-4 text-stone-500">No installments recorded yet.</p>
          ) : (
            <ol className="divide-y divide-stone-100">
              {bill.payments.map((payment, index) => (
                <li className="flex flex-wrap items-center justify-between gap-3 py-4" key={payment.id}>
                  <div className="min-w-0 flex-auto sm:flex-1">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="font-medium">Installment {index + 1}</span>
                      <time dateTime={payment.paidOn} className="text-xs text-stone-600">
                        {new Date(payment.paidOn).toLocaleDateString("en-GB", { dateStyle: "medium", timeZone: "UTC" })}
                      </time>
                      <span className="text-xs text-stone-600">{payment.method}</span>
                      {payment.updatedAt !== payment.createdAt && (
                        <span className="text-xs italic text-stone-500">Edited</span>
                      )}
                    </div>
                    {(payment.payer || payment.note) && (
                      <p className="mt-1 wrap-anywhere text-stone-600">
                        {[payment.payer, payment.note].filter(Boolean).join(" · ")}
                      </p>
                    )}
                  </div>
                  <span className="font-semibold tabular-nums text-emerald-800">{taka(payment.amount)}</span>
                  {canUpdate && (
                    <button type="button" className="secondary-button" onClick={() => edit({ bill, entry: payment })}>
                      <Pencil size={13} />
                      Edit
                    </button>
                  )}
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
    </article>
  );
}
