/*
|-----------------------------------------
| setting up enrollment request action
|-----------------------------------------
*/
"use client";

import { Dialog } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { toast } from "@/components/ui/global-toast";
import { LoadingState } from "@/components/ui/loading-state";
import { normalizeMcqMobile } from "@/lib/dashboard/mcq-exams";

export default function EnrollmentButton({ batchId, status, initialName = "", initialMobile = "" }: { batchId: string; status: "none" | "pending" | "approved" | "rejected"; initialName?: string; initialMobile?: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [name, setName] = useState(initialName);
  const [mobile, setMobile] = useState(initialMobile);
  const [amount, setAmount] = useState("");
  const [error, setError] = useState("");
  async function request(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const normalized = normalizeMcqMobile(mobile);
    if (!name.trim() || name.trim().length > 120) { setError("Enter your name (up to 120 characters)."); return; }
    if (!normalized) { setError("Enter a valid mobile number (8–15 digits)."); return; }
    const amountValue = amount === "" ? null : Number(amount);
    if (amountValue !== null && (!Number.isSafeInteger(amountValue) || amountValue < 0 || amountValue > 999_999_999)) { setError("Enter a valid amount in whole taka."); return; }
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/dashboard/my-class/v1/enrollment", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ batchId, name: name.trim(), mobile: normalized, amount: amountValue }) });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.error || "Could not send request.");
      setSubmitted(true);
      setOpen(false);
      toast.success("Enrollment request sent.");
      router.refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not send request."); }
    finally { setBusy(false); }
  }
  if (status === "approved") return <span className="inline-flex rounded-sm bg-emerald-100 px-3 py-2 text-sm font-semibold text-emerald-800">Enrolled</span>;
  if (status === "pending" || submitted) return <button type="button" className="secondary-button" disabled>Request pending</button>;
  return <Dialog.Root open={open} onOpenChange={(value) => { if (!busy) { setOpen(value); if (value) setError(""); } }}>
    <Dialog.Trigger className="primary-button">{status === "rejected" ? "Request again" : "Request enrollment"}</Dialog.Trigger>
    <Dialog.Portal>
      <Dialog.Backdrop className="fixed inset-0 z-[70] bg-stone-950/50 backdrop-blur-sm" />
      <Dialog.Popup className="fixed left-1/2 top-1/2 z-[80] flex max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-sm border border-[#eadfca] bg-white shadow-2xl outline-none">
        <div className="flex items-start justify-between gap-3 border-b border-[#eadfca] bg-[#fbf3e6] px-5 py-4"><div><Dialog.Title className="text-lg font-semibold text-stone-900">Request enrollment</Dialog.Title><Dialog.Description className="mt-1 text-sm text-stone-600">Provide your details for this request.</Dialog.Description></div><Dialog.Close aria-label="Close enrollment request" disabled={busy} className="rounded-sm p-2 text-stone-600 hover:bg-white"><X className="size-5" /></Dialog.Close></div>
        <form onSubmit={(event) => void request(event)} className="min-h-0 space-y-4 overflow-y-auto p-5">
          <label className="block text-sm font-medium text-stone-700">Name<input autoComplete="name" className="input mt-1" maxLength={120} onChange={(event) => setName(event.target.value)} required value={name} /></label>
          <label className="block text-sm font-medium text-stone-700">Mobile number<input autoComplete="tel" className="input mt-1" inputMode="tel" maxLength={40} onChange={(event) => setMobile(event.target.value)} placeholder="e.g. 01712345678" required type="tel" value={mobile} /><span className="mt-1 block text-xs font-normal text-stone-500">Enter 8–15 digits; Bangladesh country code is supported.</span></label>
          <label className="block text-sm font-medium text-stone-700">Amount (৳) <span className="font-normal text-stone-500">(optional)</span><input className="input mt-1" inputMode="numeric" min="0" max="999999999" onChange={(event) => setAmount(event.target.value)} step="1" type="number" value={amount} /></label>
          {error && <p role="alert" className="rounded-sm bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          <div className="flex flex-wrap justify-end gap-2 border-t border-[#eadfca] pt-4"><Dialog.Close className="secondary-button" disabled={busy}>Cancel</Dialog.Close><button className="primary-button" disabled={busy} type="submit">Send request</button></div>
        </form>
      </Dialog.Popup>
      {busy && <LoadingState label="Sending enrollment request" overlay />}
    </Dialog.Portal>
  </Dialog.Root>;
}
