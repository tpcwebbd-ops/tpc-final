/*
|-----------------------------------------
| setting up private assessment class files for the App
| @author: Codex
|-----------------------------------------
*/
import "server-only";

import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";

import { GridFSBucket, ObjectId } from "mongodb";

import { database } from "@/lib/db";

export type ClassPdf = { id: string; name: string; size: number; createdAt: string };
export type BatchClass = { _id: string; batchId: string; title: string; classDate?: string | null; videoUrl?: string | null; createdAt: string; pdfs: ClassPdf[] };
export const batchClasses = () => database().collection<BatchClass>("mcq_batch_classes");
const bucket = () => new GridFSBucket(database(), { bucketName: "mcq_class_pdfs" });
export async function storeClassPdf(bytes: Uint8Array, name: string, batchId: string, classId: string) {
  const id = new ObjectId();
  try {
    await pipeline(Readable.from([bytes]), bucket().openUploadStreamWithId(id, name, { metadata: { batchId, classId } }));
    return id.toHexString();
  } catch (error) {
    await bucket().delete(id).catch(() => {});
    throw error;
  }
}
export async function readClassPdf(id: string, batchId: string, classId: string) {
  if (!ObjectId.isValid(id)) return null;
  const fileId = new ObjectId(id);
  const file = await bucket().find({ _id: fileId, "metadata.batchId": batchId, "metadata.classId": classId }).next();
  if (!file) return null;
  const chunks: Buffer[] = [];
  for await (const chunk of bucket().openDownloadStream(fileId)) chunks.push(Buffer.from(chunk));
  return Buffer.concat(chunks);
}
export async function deleteClassPdf(id: string) {
  await bucket().delete(new ObjectId(id));
}
