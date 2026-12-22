/*
|-----------------------------------------
| setting up assessment class management for the App
| @author: Codex
|-----------------------------------------
*/
import "server-only";

import { randomUUID } from "node:crypto";

import { McqExamError } from "@/lib/dashboard/mcq-exams";
import { batchClasses, deleteClassPdf, readClassPdf, storeClassPdf } from "@/lib/models/mcq-class-files";
import { mcqBatchesCollection } from "@/lib/models/mcq-exams";

const maxPdfSize = 8 * 1024 * 1024;
function id(value: unknown) {
  if (typeof value !== "string" || !value || value.length > 128) throw new McqExamError(400, "Provide a valid batch and class.");
  return value;
}
async function requireBatch(batchId: string) {
  if (!(await mcqBatchesCollection().findOne({ _id: id(batchId) }))) throw new McqExamError(404, "Batch not found.");
}
function title(value: unknown) {
  if (typeof value !== "string" || !value.trim() || value.trim().length > 120) throw new McqExamError(400, "Enter a class name of up to 120 characters.");
  return value.trim();
}
export async function listBatchClasses(batchId: string) {
  await requireBatch(batchId);
  const items = await batchClasses().find({ batchId }).sort({ createdAt: 1, _id: 1 }).toArray();
  return items.map(({ _id, ...item }) => ({ id: _id, ...item }));
}
function classDetails(date: unknown, video: unknown) {
  const result: { classDate?: string | null; videoUrl?: string | null } = {};
  if (date !== undefined) {
    if (date !== null && date !== "" && (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date)) throw new McqExamError(400, "Enter a valid class date.");
    result.classDate = date ? String(date) : null;
  }
  if (video !== undefined) {
    if (video !== null && typeof video !== "string") throw new McqExamError(400, "Enter a valid HTTPS video link.");
    const value = typeof video === "string" ? video.trim() : "";
    try { if (value && (value.length > 2048 || new URL(value).protocol !== "https:")) throw new Error(); } catch { throw new McqExamError(400, "Enter a valid HTTPS video link."); }
    result.videoUrl = value || null;
  }
  return result;
}
export async function createBatchClass(batchId: string, value: unknown, date?: unknown, video?: unknown) {
  await requireBatch(batchId);
  const item = { _id: randomUUID(), batchId, title: title(value), ...classDetails(date, video), createdAt: new Date().toISOString(), pdfs: [] };
  await batchClasses().insertOne(item);
  return { id: item._id, ...item };
}
export async function renameBatchClass(batchId: string, classId: string, value: unknown, date?: unknown, video?: unknown) {
  const result = await batchClasses().updateOne({ _id: id(classId), batchId: id(batchId) }, { $set: { title: title(value), ...classDetails(date, video) } });
  if (!result.matchedCount) throw new McqExamError(404, "Class not found in this batch.");
}
export async function removeBatchClass(batchId: string, classId: string) {
  const result = await batchClasses().deleteOne({ _id: id(classId), batchId: id(batchId), pdfs: { $size: 0 } });
  if (!result.deletedCount) throw new McqExamError(409, "Class not found or still contains PDFs. Remove its PDFs first.");
}
export async function uploadBatchClassPdf(batchId: string, classId: string, file: File) {
  id(batchId); id(classId);
  if (!(file instanceof File) || !file.name.toLowerCase().endsWith(".pdf") || file.type !== "application/pdf" || file.size < 5 || file.size > maxPdfSize)
    throw new McqExamError(400, "Choose a PDF file up to 8 MB.");
  if (!(await batchClasses().findOne({ _id: classId, batchId }))) throw new McqExamError(404, "Class not found in this batch.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (new TextDecoder().decode(bytes.subarray(0, 5)) !== "%PDF-" || !new TextDecoder().decode(bytes.subarray(Math.max(0, bytes.length - 2048))).includes("%%EOF"))
    throw new McqExamError(400, "The file is not a valid PDF.");
  const name = file.name.replace(/[\\/:*?"<>|\r\n]/g, "_").slice(0, 180);
  const fileId = await storeClassPdf(bytes, name, batchId, classId);
  const pdf = { id: fileId, name, size: file.size, createdAt: new Date().toISOString() };
  try {
    const result = await batchClasses().updateOne({ _id: classId, batchId }, { $push: { pdfs: pdf } });
    if (!result.matchedCount) throw new McqExamError(404, "Class no longer exists.");
  } catch (error) {
    await deleteClassPdf(fileId).catch(() => {});
    throw error;
  }
  return pdf;
}
async function findPdf(batchId: string, classId: string, fileId: string) {
  id(batchId); id(classId); id(fileId);
  const item = await batchClasses().findOne({ _id: classId, batchId });
  const pdf = item?.pdfs.find((entry) => entry.id === fileId);
  if (!pdf) throw new McqExamError(404, "PDF not found in this class.");
  return pdf;
}
export async function downloadBatchClassPdf(batchId: string, classId: string, fileId: string) {
  const pdf = await findPdf(batchId, classId, fileId);
  const bytes = await readClassPdf(fileId, batchId, classId);
  if (!bytes) throw new McqExamError(404, "PDF file not found.");
  return { pdf, bytes };
}
export async function removeBatchClassPdf(batchId: string, classId: string, fileId: string) {
  await findPdf(batchId, classId, fileId);
  await deleteClassPdf(fileId);
  await batchClasses().updateOne({ _id: classId, batchId }, { $pull: { pdfs: { id: fileId } } });
}
