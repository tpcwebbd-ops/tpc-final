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

type Result = { userId: string; status: "unlinked" | "error"; message?: string };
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
        const body = await response.json();
        if (!response.ok) throw new Error(body.error || "Could not load billing.");
        if (body.status !== "unlinked") throw new Error("Could not verify the billing account.");
        if (active) setResult({ userId, status: "unlinked" });
      })
      .catch((error: unknown) => {
        if (active) setResult({ userId, status: "error", message: error instanceof Error ? error.message : "Could not load billing." });
      });
    return () => { active = false; };
  }, [userId, retry]);
  return <ProfileSection title="Billing and Report">
    <div className="flex items-center gap-2"><ReceiptText aria-hidden="true" className="size-5 text-emerald-700" /><h2 className="font-semibold text-stone-900">Billing information</h2></div>
    {isPending || (userId && result?.userId !== userId) ? <LoadingState label="Checking billing access" /> : !userId ? <p className="mt-4 text-sm text-stone-600">Sign in to view your billing information.</p> : result?.status === "error" ? <div className="mt-4 space-y-3"><p role="alert" className="text-sm text-red-700">{result.message}</p><button className="secondary-button" type="button" onClick={() => { setResult(null); setRetry((value) => value + 1); }}>Try again</button></div> : <div className="mt-4 rounded-sm bg-amber-50 p-4 text-sm text-stone-700"><p className="font-semibold text-amber-900">Assessment account not linked</p><p className="mt-1">A verified link between your account and your assessment student record is required before billing can be shown. Please contact an administrator.</p></div>}
  </ProfileSection>;
}
