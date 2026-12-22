/*
|-----------------------------------------
| setting up private profile billing for the App
| @author: Codex
|-----------------------------------------
*/
"use client";

import { ReceiptText } from "lucide-react";
import { useEffect, useState } from "react";

import { authClient } from "@/app/api/lib/auth-client";
import { LoadingState } from "@/components/ui/loading-state";

import { ProfileSection } from "../profile-section";

type Payment = { id: string; amount: number; paidOn: string; method: string };
type Bill = { id: string; title: string; fee: number | null; paid: number; due: number | null; credit: number; payments: Payment[] };
type Result = { userId: string } & ({ status: "unlinked" } | { status: "linked"; items: Bill[] } | { status: "error"; message: string });
const taka = (amount: number | null) => amount === null ? "Not set" : `৳${amount.toLocaleString("en-BD")}`;

export default function BillingAndReportPage() {
  const { data: session, isPending } = authClient.useSession();
  const userId = session?.user.id;
  const [result, setResult] = useState<Result | null>(null);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (!userId) return;
    let active = true;
    fetch("/api/dashboard/profile/v1/billing", { cache: "no-store" })
      .then(async (response) => {
        const body = await response.json().catch(() => null);
        if (!response.ok) throw new Error(body?.error || "Could not load billing. Please try again.");
        if (body?.status === "unlinked") return { userId, status: "unlinked" as const };
        if (body?.status === "linked" && Array.isArray(body.items)) return { userId, status: "linked" as const, items: body.items as Bill[] };
        throw new Error("Could not verify the billing account.");
      })
      .then((value) => { if (active) setResult(value); })
      .catch((error: unknown) => {
        if (active) setResult({ userId, status: "error", message: error instanceof Error ? error.message : "Could not load billing." });
      });
    return () => { active = false; };
  }, [userId, retry]);

  return <ProfileSection title="Billing and Report">
    <div className="flex items-center gap-2"><ReceiptText aria-hidden="true" className="size-5 text-emerald-700" /><h2 className="font-semibold text-stone-900">Billing information</h2></div>
    {isPending || (userId && result?.userId !== userId) ? <LoadingState label="Checking billing access" overlay /> : !userId ? <p className="mt-4 text-sm text-stone-600">Sign in to view your billing information.</p> : result?.status === "error" ? <div className="mt-4 space-y-3"><p role="alert" className="text-sm text-red-700">{result.message}</p><button className="secondary-button" type="button" onClick={() => { setResult(null); setRetry((value) => value + 1); }}>Try again</button></div> : result?.status === "unlinked" ? <div className="mt-4 rounded-sm bg-amber-50 p-4 text-sm text-stone-700"><p className="font-semibold text-amber-900">Assessment account not linked</p><p className="mt-1">A verified link between your account and your assessment student record is required before billing can be shown. Please contact an administrator.</p></div> : result?.status === "linked" && <div className="mt-4 space-y-4">
      {!result.items.length && <p className="rounded-sm bg-amber-50 p-4 text-sm text-stone-600">No linked batches are available yet.</p>}
      {result.items.map((bill) => <section key={bill.id} className="rounded-sm border border-[#eadfca] p-4 sm:p-5">
        <h3 className="font-semibold text-stone-900">{bill.title}</h3>
        <dl className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">{([["Course fee", taka(bill.fee)], ["Paid", taka(bill.paid)], ["Due", taka(bill.due)], ["Credit", taka(bill.credit)]] as const).map(([label, value]) => <div key={label} className="rounded-sm bg-[#fffaf0] p-3"><dt className="text-xs text-stone-600">{label}</dt><dd className="mt-1 font-semibold text-stone-900">{value}</dd></div>)}</dl>
        <h4 className="mt-4 text-sm font-semibold text-stone-800">Payment history</h4>
        {bill.payments.length ? <ul className="mt-2 divide-y divide-stone-100">{bill.payments.map((payment) => <li key={payment.id} className="flex flex-wrap justify-between gap-2 py-2 text-sm text-stone-700"><span>{payment.paidOn} · {payment.method}</span><span className="font-semibold">{taka(payment.amount)}</span></li>)}</ul> : <p className="mt-2 text-sm text-stone-500">No payments recorded yet.</p>}
      </section>)}
    </div>}
  </ProfileSection>;
}
