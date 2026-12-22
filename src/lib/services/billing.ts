/*
|-----------------------------------------
| setting up billing.ts for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
| @copyright: Toufiquer, 21 December, 2026
|-----------------------------------------
*/

import "server-only";

import { randomUUID } from "node:crypto";

import {
  balance,
  billingToday,
  defaultCourseFee,
  paymentMethods,
  type BatchBill,
  type BillingRecord,
  type Installment,
} from "@/lib/dashboard/billing";
import { billingCollection } from "@/lib/models/billing";
import { mcqBatchesCollection } from "@/lib/models/mcq-exams";
import { mcqBatchOptions } from "@/lib/services/mcq-exams";

export class BillingError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

function record(saved?: BillingRecord | null): BillingRecord {
  if (!saved) return { fee: defaultCourseFee, payments: [], version: 0 };
  const { fee, payments, version } = saved;
  return { ...saved, fee, payments, version };
}

export async function listBatchBills(): Promise<BatchBill[]> {
  const batches = await mcqBatchOptions();
  const saved = await billingCollection()
    .find({ _id: { $in: batches.map((batch) => batch.id) } })
    .toArray();
  const byId = new Map(saved.map((bill) => [bill._id, bill]));
  return batches.map((batch) => ({ ...batch, ...record(byId.get(batch.id)) }));
}

function amount(value: unknown) {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 1 || value > 999_999_999)
    throw new BillingError(400, "Enter a positive whole taka amount up to 999,999,999.");
  return value;
}

function optionalText(value: unknown, max: number) {
  if (value == null) return "";
  if (typeof value !== "string" || value.trim().length > max)
    throw new BillingError(400, `Use at most ${max} characters.`);
  return value.trim();
}

export function billingPayment(input: Record<string, unknown>, previous?: Installment): Installment {
  const { paidOn, method } = input;
  if (
    typeof paidOn !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(paidOn) ||
    !Number.isFinite(Date.parse(paidOn)) ||
    new Date(paidOn).toISOString().slice(0, 10) !== paidOn ||
    paidOn > billingToday()
  )
    throw new BillingError(400, "Enter a valid payment date up to today.");
  const selected = paymentMethods.find((option) => option === method);
  if (!selected) throw new BillingError(400, "Select a payment method.");
  const now = new Date().toISOString();
  return {
    id: previous?.id ?? randomUUID(),
    amount: amount(input.amount),
    paidOn,
    method: selected,
    payer: optionalText(input.payer, 120),
    note: optionalText(input.note, 300),
    createdAt: previous?.createdAt ?? now,
    updatedAt: now,
  };
}

const conflict = () => new BillingError(409, "This batch has changed. Refresh billing and review the latest payments.");

export async function saveBatchBill(value: unknown, method: string): Promise<BatchBill> {
  const input = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  const { batchId, version, paymentId } = input;
  if (typeof batchId !== "string" || !batchId || batchId.length > 128 || !Number.isSafeInteger(version))
    throw new BillingError(400, "Provide a batch and its current version.");
  const batch = await mcqBatchesCollection().findOne({ _id: batchId });
  if (!batch) throw new BillingError(404, "Batch not found.");
  const collection = billingCollection();
  const bill = record(await collection.findOne({ _id: batchId }));
  if (bill.version !== version) throw conflict();

  if (method === "POST") {
    bill.payments.push(billingPayment(input));
  } else if (input.fee !== undefined) {
    bill.fee = amount(input.fee);
  } else {
    const index = bill.payments.findIndex((entry) => entry.id === paymentId);
    if (index < 0) throw new BillingError(404, "Payment not found in this batch.");
    bill.payments[index] = billingPayment(input, bill.payments[index]);
  }
  if (balance(bill).due < 0) throw new BillingError(400, "Total payments cannot exceed the course fee.");
  bill.version += 1;
  // Compare and swap the complete balance so simultaneous edits cannot overwrite a payment.
  try {
    if (version === 0) {
      await collection.insertOne({ _id: batchId, ...bill });
    } else {
      const result = await collection.replaceOne({ _id: batchId, version }, bill);
      if (!result.matchedCount) throw conflict();
    }
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === 11000) throw conflict();
    throw error;
  }
  return { id: batch.id, title: batch.title, shortCode: batch.shortCode, ...bill };
}
