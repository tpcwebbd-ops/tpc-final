/*
|-----------------------------------------
| setting up student billing summaries and filters for the App
| @author: Codex
|-----------------------------------------
*/
import type { StudentBatchBill, StudentBillingRow } from "@/lib/dashboard/billing";

export type BillingStatusFilter = "all" | "due" | "paid" | "credit" | "unknown" | "review";
export function billingViewSummary(bills: StudentBatchBill[]) {
  const current = bills.flatMap((bill) => bill.students.filter((student) => student.current));
  const stableIds = new Set(current.filter((student) => !student.id.startsWith("legacy:")).map((student) => student.id));
  return {
    participants: current.length,
    identifiedStudents: stableIds.size,
    unidentified: current.filter((student) => student.id.startsWith("legacy:")).length,
    fees: current.reduce((sum, student) => sum + BigInt(student.fee ?? 0), BigInt(0)),
    paid: current.reduce((sum, student) => sum + BigInt(student.paid), BigInt(0)),
    due: current.reduce((sum, student) => sum + BigInt(student.due ?? 0), BigInt(0)),
    credit: current.reduce((sum, student) => sum + BigInt(student.credit), BigInt(0)),
    missingFees: current.filter((student) => student.fee === null).length,
    inactive: bills.reduce((sum, bill) => sum + bill.students.filter((student) => !student.current).length, 0),
  };
}
export function filterBillingStudents(students: StudentBillingRow[], search: string, status: BillingStatusFilter) {
  const query = search.trim().toLocaleLowerCase();
  return students.filter((student) => {
    if (query && ![student.name, student.mobile, student.id].some((field) => field.toLocaleLowerCase().includes(query))) return false;
    if (status === "review") return !student.current || student.id.startsWith("legacy:");
    if (status === "unknown") return student.fee === null;
    if (status === "credit") return student.credit > 0;
    if (status === "due") return student.due !== null && student.due > 0;
    if (status === "paid") return student.fee !== null && student.due === 0 && student.credit === 0;
    return true;
  });
}
export function billingPage<T>(items: T[], requested: number, size: number) {
  const pages = Math.max(1, Math.ceil(items.length / size));
  const page = Math.max(1, Math.min(requested, pages));
  return { page, items: items.slice((page - 1) * size, page * size) };
}
