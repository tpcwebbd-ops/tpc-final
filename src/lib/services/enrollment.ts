/*
|-----------------------------------------
| setting up student enrollment requests
|-----------------------------------------
*/
import "server-only";
import { McqExamError, normalizeMcqMobile } from "@/lib/dashboard/mcq-exams";
import { enrollmentRequests } from "@/lib/models/enrollment-requests";
import { mcqBatchesCollection } from "@/lib/models/mcq-exams";
import { studentAccountLinks } from "@/lib/models/student-account-links";

function validId(value: unknown): value is string { return typeof value === "string" && value.length > 0 && value.length <= 128 && !value.includes(":"); }
export async function courseCatalog(userId: string) {
  const [batches, requests, link] = await Promise.all([
    mcqBatchesCollection().find({}).sort({ title: 1, _id: 1 }).toArray(),
    enrollmentRequests().find({ userId }).toArray(),
    studentAccountLinks().findOne({ _id: userId }),
  ]);
  return batches.map((batch) => ({ id: batch.id, title: batch.title, imageUrl: batch.imageUrl ?? null, courseTitle: batch.courseTitle ?? null, description: batch.courseDescription ?? null, duration: batch.courseDuration ?? null, batchSize: batch.displayBatchSize ?? null, fee: batch.studentFee ?? null, startDate: batch.startDate ?? null, endDate: batch.endDate ?? null, status: link?.batchIds?.includes(batch.id) || requests.some((r) => r.batchId === batch.id && r.status === "approved") ? "approved" as const : requests.find((r) => r.batchId === batch.id)?.status ?? ("none" as const) }));
}
export async function requestEnrollment(user: { id: string; email: string; emailVerified: boolean }, batchId: unknown, details: unknown) {
  if (!validId(batchId) || !validId(user.id)) throw new McqExamError(400, "Invalid batch.");
  if (!user.emailVerified) throw new McqExamError(403, "Verify your account email first.");
  const input = details && typeof details === "object" ? details as Record<string, unknown> : {};
  const name = typeof input.name === "string" ? input.name.trim() : "";
  if (!name || name.length > 120 || /[\u0000-\u001f\u007f]/.test(name)) throw new McqExamError(400, "Enter a name of up to 120 characters.");
  const mobile = normalizeMcqMobile(input.mobile);
  if (!mobile) throw new McqExamError(400, "Enter a valid mobile number (8–15 digits).");
  const amount = input.amount == null ? null : input.amount;
  if (amount !== null && (typeof amount !== "number" || !Number.isSafeInteger(amount) || amount < 0 || amount > 999_999_999))
    throw new McqExamError(400, "Enter a valid amount in whole taka.");
  if (!(await mcqBatchesCollection().findOne({ _id: batchId }))) throw new McqExamError(404, "Batch not found.");
  const _id = `${batchId}:${user.id}`;
  if ((await studentAccountLinks().findOne({ _id: user.id }))?.batchIds?.includes(batchId)) throw new McqExamError(409, "You already have access to this batch.");
  const now = new Date().toISOString();
  try {
    await enrollmentRequests().insertOne({ _id, batchId, userId: user.id, name, mobile, amount, email: user.email, status: "pending", requestedAt: now });
  } catch (error) {
    if (!error || typeof error !== "object" || !("code" in error) || error.code !== 11000) throw error;
    const result = await enrollmentRequests().updateOne({ _id, status: "rejected" }, { $set: { status: "pending", requestedAt: now, name, mobile, amount, email: user.email }, $unset: { reviewedAt: "", reviewedBy: "" } });
    if (!result.modifiedCount) throw new McqExamError(409, "A request is already pending or approved.");
  }
}
export async function batchEnrollmentRequests(batchId: string) {
  if (!validId(batchId)) throw new McqExamError(400, "Invalid batch.");
  return enrollmentRequests().find({ batchId }).sort({ requestedAt: -1, _id: 1 }).toArray();
}
export async function listEnrollmentRequests(page: number, pageSize: number, status: string) {
  if (!Number.isSafeInteger(page) || page < 1 || page > 100_000 || ![10, 25, 50, 100].includes(pageSize))
    throw new McqExamError(400, "Provide a valid page and page size.");
  if (status && !["pending", "approved", "rejected"].includes(status))
    throw new McqExamError(400, "Provide a valid request status.");
  const filter = status ? { status: status as "pending" | "approved" | "rejected" } : {};
  const collection = enrollmentRequests();
  const [requests, total] = await Promise.all([
    collection.find(filter).sort({ requestedAt: -1, _id: 1 }).skip((page - 1) * pageSize).limit(pageSize).toArray(),
    collection.countDocuments(filter),
  ]);
  const ids = [...new Set(requests.map((item) => item.batchId))];
  const batches = ids.length ? await mcqBatchesCollection().find({ _id: { $in: ids } }).toArray() : [];
  const titles = new Map(batches.map((batch) => [batch.id, batch.title]));
  return { items: requests.map(({ batchId, userId, name, mobile, amount, email, status, requestedAt, reviewedAt }) => ({ batchId, batchTitle: titles.get(batchId) ?? "Batch unavailable", userId, name, mobile, amount, email, status, requestedAt, reviewedAt })), total, page, pageSize };
}
export async function reviewEnrollment(batchId: string, userId: string, decision: unknown, actor: string) {
  if (!validId(batchId) || !validId(userId) || (decision !== "approved" && decision !== "rejected")) throw new McqExamError(400, "Invalid request.");
  const result = await enrollmentRequests().updateOne({ _id: `${batchId}:${userId}`, batchId, userId, status: "pending" }, { $set: { status: decision, reviewedBy: actor, reviewedAt: new Date().toISOString() } });
  if (!result.modifiedCount) throw new McqExamError(409, "The request has already been reviewed or was not found.");
}
