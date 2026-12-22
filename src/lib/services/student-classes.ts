/*
|-----------------------------------------
| setting up private student class access
|-----------------------------------------
*/
import "server-only";

import { McqExamError } from "@/lib/dashboard/mcq-exams";
import { usersCollection } from "@/lib/models/auth";
import { enrollmentRequests } from "@/lib/models/enrollment-requests";
import { mcqStudentIdsCollection } from "@/lib/models/mcq-exams";
import { studentAccountLinks } from "@/lib/models/student-account-links";
import { listBatchClasses, downloadBatchClassPdf } from "@/lib/services/mcq-class-files";
import { getEnrolledStudentBatches, mcqBatchStudents } from "@/lib/services/mcq-exams";

export async function linkStudentAccount(batchId: string, studentId: string, email: string, actor: string, remove = false) {
  if (!batchId || batchId.length > 128 || !/^\d{6}$/.test(studentId) || typeof email !== "string" || email.length > 254)
    throw new McqExamError(400, "Provide a valid student and account email.");
  const participant = (await mcqBatchStudents(batchId)).students.find((student) => student.id === studentId);
  if (!participant) throw new McqExamError(404, "Student not found in this batch.");
  const account = await usersCollection().findOne({ email: email.trim().toLowerCase() });
  if (!account || account.emailVerified !== true) throw new McqExamError(404, "A verified account with this email was not found.");
  const accountId = String(account._id);
  if (remove) {
    await studentAccountLinks().updateOne({ _id: accountId, studentId }, { $pull: { batchIds: batchId } });
    await studentAccountLinks().deleteOne({ _id: accountId, studentId, batchIds: { $size: 0 } });
  } else {
    const student = await mcqStudentIdsCollection().findOne({ _id: studentId });
    if (!student) throw new McqExamError(404, "Student identity not found.");
    const current = await studentAccountLinks().findOne({ _id: accountId });
    if (current && current.studentId !== studentId) throw new McqExamError(409, "This account is already linked to another student. Unlink its batches first.");
    try {
      await studentAccountLinks().updateOne({ _id: accountId, studentId }, { $set: { studentId, linkedBy: actor, linkedAt: new Date().toISOString() }, $addToSet: { batchIds: batchId } }, { upsert: true });
    } catch (error) {
      if (error && typeof error === "object" && "code" in error && error.code === 11000) throw new McqExamError(409, "This account is already linked to another student.");
      throw error;
    }
  }
}

export async function linkedStudentClasses(userId: string) {
  const [link, requests] = await Promise.all([studentAccountLinks().findOne({ _id: userId }), enrollmentRequests().find({ userId, status: "approved" }).toArray()]);
  const student = link ? await mcqStudentIdsCollection().findOne({ _id: link.studentId }) : null;
  const batchIds = [...new Set([...(student ? link?.batchIds ?? [] : []), ...requests.map((item) => item.batchId)])];
  if (!student && !batchIds.length) return null;
  const batches = await getEnrolledStudentBatches(batchIds, student ? link?.studentId : undefined);
  return { student: student && link ? { id: link.studentId, name: student.name, mobile: student.mobile } : null, batches: await Promise.all(batches.map(async (batch) => ({ ...batch, classes: await listBatchClasses(batch.id) }))) };
}

export async function linkedStudentPdf(userId: string, batchId: string, classId: string, fileId: string) {
  const [link, approved] = await Promise.all([studentAccountLinks().findOne({ _id: userId }), enrollmentRequests().findOne({ userId, batchId, status: "approved" })]);
  if (!approved && (!link?.batchIds?.includes(batchId) || !(await mcqStudentIdsCollection().findOne({ _id: link.studentId })))) throw new McqExamError(404, "File not found.");
  return downloadBatchClassPdf(batchId, classId, fileId);
}
