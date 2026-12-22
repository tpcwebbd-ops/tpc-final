/*
|-----------------------------------------
| setting up billing.ts for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
| @copyright: Toufiquer, 21 December, 2026
|-----------------------------------------
*/

import type { McqBatchOption } from "@/lib/dashboard/mcq-exams";

export const defaultCourseFee = 15_000;
export const paymentMethods = ["Cash", "bKash", "Nagad", "Bank transfer", "Card", "Other"] as const;

export type Installment = {
  id: string;
  amount: number;
  paidOn: string;
  payer: string;
  method: (typeof paymentMethods)[number];
  note: string;
  createdAt: string;
  updatedAt: string;
};

export type StudentPayment = Installment & { studentId: string; trashedAt?: string | null };
export type BillingStudentRef = { id: string; name: string; mobile: string };
export type BillingRecord = {
  fee: number;
  payments: Installment[];
  version: number;
  studentPayments?: StudentPayment[];
  legacyAssignments?: Record<string, string>;
  legacyTrash?: string[];
  studentSnapshots?: BillingStudentRef[];
};
export type StudentBillingRow = BillingStudentRef & { current: boolean; fee: number | null; paid: number; due: number | null; credit: number; payments: (Installment & { legacy: boolean; trashedAt?: string | null })[] };
export type StudentBatchBill = { id: string; title: string; fee: number | null; version: number; students: StudentBillingRow[]; legacyFee: number | null; unassigned: (Installment & { trashedAt?: string | null })[] };
export type BatchBill = McqBatchOption & BillingRecord;

export function billingToday() {
  return new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Dhaka" });
}

export function balance({ fee, payments }: BillingRecord) {
  const paid = payments.reduce((sum, payment) => sum + payment.amount, 0);
  const due = fee - paid;
  return { fee, paid, due, status: due === 0 ? "Paid" : paid === 0 ? "Unpaid" : "Partial" };
}

export function billingTotals(bills: BatchBill[]) {
  return bills.reduce(
    (total, bill) => {
      const { fee, paid, due } = balance(bill);
      return {
        fee: total.fee + fee,
        paid: total.paid + paid,
        due: total.due + due,
        count: total.count + bill.payments.length,
      };
    },
    { fee: 0, paid: 0, due: 0, count: 0 },
  );
}
