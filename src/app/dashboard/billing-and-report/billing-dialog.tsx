/*
|-----------------------------------------
| setting up billing-dialog.tsx for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
| @copyright: Toufiquer, 21 December, 2026
|-----------------------------------------
*/

import { X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { LoadingState } from "@/components/ui/loading-state";
import { balance, billingToday, paymentMethods, type BatchBill, type Installment } from "@/lib/dashboard/billing";
import { billingError, useSaveBatchBillMutation } from "@/redux/features/dashboard/billing/billingSlice";

export type Editor = { bill: BatchBill; entry: "fee" | "new" | Installment };
export const taka = (value: number) => "৳" + value.toLocaleString("en-BD");

export function BillingDialog({
  editor,
  close,
  saved,
}: {
  editor: Editor;
  close: () => void;
  saved: (message: string) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { bill, entry } = editor;
  const fee = entry === "fee";
  const payment = typeof entry === "object" ? entry : null;
  const { paid, due } = balance(bill);
  const available = due + (payment?.amount ?? 0);
  const [value, setValue] = useState(fee ? String(bill.fee) : String(payment?.amount ?? ""));
  const [save, { isLoading, error }] = useSaveBatchBillMutation();
  const title = fee ? "Edit course fee" : payment ? "Edit payment" : "Add payment";
  const projected = fee ? Number(value) - paid : available - Number(value);
  const today = billingToday();

  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isLoading) return;
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    const details = fee ? { fee: Number(value) } : { ...fields, amount: Number(value), paymentId: payment?.id };
    const result = await save({
      method: entry === "new" ? "POST" : "PATCH",
      body: { batchId: bill.id, version: bill.version, ...details },
    });
    if (result.data) {
      saved(
        `${fee ? "Course fee updated" : payment ? "Payment updated" : "Payment added"} for ${bill.title}. ${taka(balance(result.data.item).due)} due.`,
      );
    }
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby="billing-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!isLoading) close();
      }}
      className="m-auto max-h-[90dvh] w-[min(28rem,94vw)] rounded-lg border border-[#eadfca] bg-white p-5 text-sm text-stone-800 shadow-xl backdrop:bg-stone-950/40 sm:p-6"
    >
      <div className="flex items-center justify-between">
        <h2 id="billing-title" className="text-lg font-semibold">
          {title}
        </h2>
        <button className="p-1" aria-label="Close" disabled={isLoading} onClick={close} type="button">
          <X size={18} />
        </button>
      </div>
      <p className="mt-1 wrap-anywhere font-medium text-amber-900">{bill.title}</p>
      <div className="my-4 flex flex-wrap justify-between gap-2 rounded-sm bg-stone-50 p-3 text-xs tabular-nums">
        <span>Fee {taka(bill.fee)}</span>
        <span>Paid {taka(paid)}</span>
        <span>Due {taka(due)}</span>
      </div>
      <form onSubmit={submit} className="space-y-4">
        <label className="block font-medium">
          {fee ? "Course fee" : "Payment amount"} (৳)
          <input
            className="input mt-1"
            required
            inputMode="numeric"
            type="number"
            step="1"
            min={fee ? Math.max(1, paid) : 1}
            max={fee ? 999999999 : available}
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
        </label>
        {!fee && (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <label>
                Payment date
                <input
                  className="input mt-1"
                  type="date"
                  name="paidOn"
                  required
                  max={today}
                  defaultValue={payment?.paidOn ?? today}
                />
              </label>
              <label>
                Method
                <select className="input mt-1" name="method" defaultValue={payment?.method}>
                  {paymentMethods.map((method) => (
                    <option key={method}>{method}</option>
                  ))}
                </select>
              </label>
            </div>
            <label className="block">
              Payer name (optional)
              <input className="input mt-1" name="payer" maxLength={120} defaultValue={payment?.payer} />
            </label>
            <label className="block">
              Note or reference (optional)
              <input className="input mt-1" name="note" maxLength={300} defaultValue={payment?.note} />
            </label>
          </>
        )}
        {value &&
          (projected < 0 ? (
            <p className="text-red-700">
              {fee ? "The fee cannot be less than the amount paid." : "This payment exceeds the outstanding balance."}
            </p>
          ) : (
            <p
              aria-live="polite"
              className="flex justify-between rounded-sm bg-emerald-50 p-3 font-semibold text-emerald-900"
            >
              Due after saving <span>{taka(projected)}</span>
            </p>
          ))}
        {error && (
          <p role="alert" className="text-red-700">
            {billingError(error)}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <button type="button" disabled={isLoading} className="secondary-button" onClick={close}>
            Cancel
          </button>
          <button type="submit" className="primary-button" disabled={isLoading || projected < 0}>
            {isLoading ? "Saving…" : fee ? "Save fee" : "Save payment"}
          </button>
        </div>
      </form>
      {isLoading && <LoadingState label="Saving billing" overlay />}
    </dialog>
  );
}
