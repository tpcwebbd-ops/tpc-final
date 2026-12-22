/*
|-----------------------------------------
| setting up private profile billing
| @author: Codex
|-----------------------------------------
*/
import "server-only";

import { billingCollection } from "@/lib/models/billing";
import { mcqBatchesCollection, mcqStudentIdsCollection } from "@/lib/models/mcq-exams";
import { studentAccountLinks } from "@/lib/models/student-account-links";

export async function getProfileBilling(userId: string) {
  const link = await studentAccountLinks().findOne({ _id: userId });
  if (!link || !(await mcqStudentIdsCollection().findOne({ _id: link.studentId }))) return { status: "unlinked" as const };
  const ids = [...new Set(link.batchIds ?? [])];
  const [batches, bills] = await Promise.all([
    mcqBatchesCollection().find({ _id: { $in: ids } }).toArray(),
    billingCollection().find({ _id: { $in: ids } }).toArray(),
  ]);
  const byId = new Map(bills.map((bill) => [bill._id, bill]));
  const items = batches.map((batch) => {
    const bill = byId.get(batch.id);
    const legacyTrash = new Set(bill?.legacyTrash ?? []);
    const payments = [
      ...(bill?.studentPayments ?? []).filter((payment) => payment.studentId === link.studentId && !payment.trashedAt),
      ...(bill?.payments ?? []).filter((payment) => bill?.legacyAssignments?.[payment.id] === link.studentId && !legacyTrash.has(payment.id)),
    ].map(({ id, amount, paidOn, method }) => ({ id, amount, paidOn, method }))
      .sort((a, b) => b.paidOn.localeCompare(a.paidOn) || a.id.localeCompare(b.id));
    const paid = payments.reduce((total, payment) => total + payment.amount, 0);
    const fee = batch.studentFee ?? null;
    return { id: batch.id, title: batch.title, fee, paid, due: fee === null ? null : Math.max(0, fee - paid), credit: fee === null ? 0 : Math.max(0, paid - fee), payments };
  });
  return { status: "linked" as const, items };
}
