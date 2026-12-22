/*
|-----------------------------------------
| setting up student batch billing for the App
| @author: Codex
|-----------------------------------------
*/
import "server-only";

import { defaultCourseFee, type BillingRecord, type BillingStudentRef, type StudentBatchBill, type StudentPayment } from "@/lib/dashboard/billing";
import { billingCollection } from "@/lib/models/billing";
import { mcqBatchesCollection } from "@/lib/models/mcq-exams";
import { BillingError, billingPayment } from "@/lib/services/billing";
import { mcqBatchStudents } from "@/lib/services/mcq-exams";

function base(saved?: BillingRecord | null): BillingRecord {
  return saved ? { ...saved } : { fee: defaultCourseFee, payments: [], version: 0 };
}
function safeId(value: unknown) {
  if (typeof value !== "string" || !value || value.length > 240) throw new BillingError(400, "Provide a valid batch, student, and payment.");
  return value;
}
function activeSum(payments: { amount: number; trashedAt?: string | null }[]) {
  const total = payments.filter((item) => !item.trashedAt).reduce((sum, item) => sum + item.amount, 0);
  if (!Number.isSafeInteger(total)) throw new BillingError(409, "Payment total exceeds the supported range.");
  return total;
}
async function context(batchId: string) {
  const batch = await mcqBatchesCollection().findOne({ _id: batchId });
  if (!batch) throw new BillingError(404, "Batch not found.");
  const [participants, saved] = await Promise.all([mcqBatchStudents(batchId), billingCollection().findOne({ _id: batchId })]);
  return { batch, participants: participants.students, saved, bill: base(saved) };
}
function view(ctx: Awaited<ReturnType<typeof context>>): StudentBatchBill {
  const { batch, participants, saved, bill } = ctx;
  const current = new Set(participants.map((s) => s.id));
  const refs = new Map<string, BillingStudentRef>((bill.studentSnapshots ?? []).map((s) => [s.id, s]));
  for (const student of participants) refs.set(student.id, { id: student.id, name: student.name, mobile: student.mobile });
  const assignments = bill.legacyAssignments ?? {};
  const trash = new Set(bill.legacyTrash ?? []);
  const fee = batch.studentFee ?? null;
  const students = [...refs.values()].map((student) => {
    const payments = [
      ...(bill.studentPayments ?? []).filter((p) => p.studentId === student.id).map((p) => ({ ...p, legacy: false })),
      ...bill.payments.filter((p) => assignments[p.id] === student.id).map((p) => ({ ...p, legacy: true, trashedAt: trash.has(p.id) ? "trashed" : null })),
    ];
    const paid = activeSum(payments);
    return { ...student, current: current.has(student.id), fee, paid, due: fee === null ? null : Math.max(0, fee - paid), credit: fee === null ? 0 : Math.max(0, paid - fee), payments };
  });
  return { id: batch.id, title: batch.title, fee, version: bill.version, students, legacyFee: saved?.fee ?? null, unassigned: bill.payments.filter((p) => !assignments[p.id]).map((p) => ({ ...p, trashedAt: trash.has(p.id) ? "trashed" : null })) };
}
export async function listStudentBills() {
  const batches = await mcqBatchesCollection().find({}).sort({ title: 1, _id: 1 }).toArray();
  return Promise.all(batches.map(async (batch) => view(await context(batch.id))));
}
export async function mutateStudentBill(value: unknown, method: string) {
  const input = value && typeof value === "object" ? value as Record<string, unknown> : {};
  const batchId = safeId(input.batchId);
  const studentId = safeId(input.studentId);
  const { version } = input;
  if (!Number.isSafeInteger(version) || Number(version) < 0) throw new BillingError(400, "Provide the current billing version.");
  const ctx = await context(batchId);
  const bill = ctx.bill;
  if (bill.version !== version) throw new BillingError(409, "Billing changed. Refresh and review the latest records.");
  const participant = ctx.participants.find((s) => s.id === studentId);
  const snapshot = (bill.studentSnapshots ?? []).find((s) => s.id === studentId);
  if (!participant && !snapshot) throw new BillingError(404, "Student is not a participant in this batch.");
  if (studentId.startsWith("legacy:") && (method === "POST" || input.action === "assign"))
    throw new BillingError(409, "This older participant has no stable student ID. Resolve their identity before assigning payments.");
  const ref = participant ? { id: participant.id, name: participant.name, mobile: participant.mobile } : snapshot!;
  bill.studentSnapshots = [...(bill.studentSnapshots ?? []).filter((s) => s.id !== studentId), ref];
  bill.studentPayments = [...(bill.studentPayments ?? [])];
  bill.legacyAssignments = { ...(bill.legacyAssignments ?? {}) };
  bill.legacyTrash = [...(bill.legacyTrash ?? [])];
  if (method === "PATCH" && input.action === "transfer") {
    const fromId = safeId(input.fromStudentId);
    if (!participant || fromId === studentId || ctx.participants.some((s) => s.id === fromId) || !(bill.studentSnapshots ?? []).some((s) => s.id === fromId))
      throw new BillingError(409, "Select an inactive billing identity and a current participant.");
    bill.studentPayments = bill.studentPayments.map((payment) => payment.studentId === fromId ? { ...payment, studentId } : payment);
    for (const [paymentId, assignedId] of Object.entries(bill.legacyAssignments))
      if (assignedId === fromId) bill.legacyAssignments[paymentId] = studentId;
    bill.studentSnapshots = bill.studentSnapshots.filter((s) => s.id !== fromId);
  } else if (method === "POST") {
    if (!participant) throw new BillingError(409, "Only current batch participants can receive a new payment.");
    if (ctx.batch.studentFee == null) throw new BillingError(409, "Set the batch fee per student first.");
    bill.studentPayments.push({ ...billingPayment(input), studentId, trashedAt: null });
  } else if (input.action === "assign") {
    if (method !== "PATCH" || !participant) throw new BillingError(400, "Select a current batch participant.");
    const paymentId = safeId(input.paymentId);
    if (!bill.payments.some((p) => p.id === paymentId)) throw new BillingError(404, "Legacy payment not found.");
    if (bill.legacyAssignments[paymentId]) throw new BillingError(409, "This legacy payment has already been assigned.");
    bill.legacyAssignments[paymentId] = studentId;
  } else {
    const paymentId = safeId(input.paymentId);
    const index = bill.studentPayments.findIndex((p) => p.id === paymentId && p.studentId === studentId);
    const legacy = bill.payments.find((p) => p.id === paymentId && bill.legacyAssignments?.[p.id] === studentId);
    if (index < 0 && !legacy) throw new BillingError(404, "Payment not found for this student and batch.");
    const existing = index < 0 ? legacy! : bill.studentPayments[index];
    const trashed = index < 0 ? bill.legacyTrash.includes(paymentId) : Boolean(bill.studentPayments[index].trashedAt);
    if (method === "PATCH" && input.action === "unassign") {
      if (!legacy) throw new BillingError(400, "Only reconciled legacy payments can be returned for review.");
      delete bill.legacyAssignments[paymentId];
    } else if (method === "DELETE") {
      if (trashed) throw new BillingError(409, "Payment is already in Trash.");
      if (index < 0) bill.legacyTrash.push(paymentId);
      else bill.studentPayments[index] = { ...bill.studentPayments[index], trashedAt: new Date().toISOString() };
    } else if (method === "PATCH" && input.action === "restore") {
      if (!trashed) throw new BillingError(409, "Payment is not in Trash.");
      if (index < 0) bill.legacyTrash = bill.legacyTrash.filter((id) => id !== paymentId);
      else bill.studentPayments[index] = { ...bill.studentPayments[index], trashedAt: null };
    } else if (method === "PATCH" && input.action === "edit") {
      if (trashed) throw new BillingError(409, "Restore this payment before editing it.");
      const updated = billingPayment(input, existing);
      if (index < 0) bill.payments = bill.payments.map((p) => p.id === paymentId ? updated : p);
      else bill.studentPayments[index] = { ...updated, studentId, trashedAt: null } as StudentPayment;
    } else throw new BillingError(400, "Invalid billing action.");
  }
  activeSum([...(bill.studentPayments ?? []), ...bill.payments]);
  bill.version++;
  try {
    if (!ctx.saved) await billingCollection().insertOne({ _id: batchId, ...bill });
    else {
      const result = await billingCollection().replaceOne({ _id: batchId, version: Number(version) }, bill);
      if (!result.matchedCount) throw new BillingError(409, "Billing changed. Refresh and review the latest records.");
    }
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === 11000) throw new BillingError(409, "Billing changed. Refresh and review the latest records.");
    throw error;
  }
  return view({ ...ctx, saved: { _id: batchId, ...bill }, bill });
}
