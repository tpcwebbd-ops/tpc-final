/*
|-----------------------------------------
| setting up durable public MCQ exams, student quotas, and attempts
|-----------------------------------------
*/

import "server-only";

import type { ClientSession } from "mongodb";

import type { McqBatch, McqExam, McqExamKind, McqExamStatus, McqQuestion } from "@/lib/dashboard/mcq-exams";
import { database, mongoClient } from "@/lib/db";

export function withMcqTransaction<T>(work: (session: ClientSession) => Promise<T>) {
  return mongoClient.withSession((session) => session.withTransaction(work));
}

// The current number is first. A single unique index also protects retired numbers.
export type McqStudentProfile = {
  _id: string;
  numbers: string[];
  // A previous shared number still belongs to the students who kept it.
  previousSharedMobiles?: string[];
  name?: string | null;
  lastRegistrationId?: string;
  revision?: number;
};
export const mcqStudentProfilesCollection = () => database().collection<McqStudentProfile>("mcq_student_profiles");
// A shared parent number can have a separate student ID for each name.
export const mcqStudentIdsCollection = () =>
  database().collection<{ _id: string; mobile: string; name: string }>("mcq_student_ids");

// Older exams have no status; they remain running until explicitly changed.
export type McqExamDocument = Omit<McqExam, "status" | "batchId"> & {
  _id: string;
  status?: McqExamStatus;
  batchId?: string | null;
  deleting?: boolean;
};
export type McqBatchDocument = McqBatch & { _id: string };
export type McqAccountDocument = {
  _id: string;
  examId: string;
  mobile: string;
  batchId?: string | null;
  used: number;
  activeAttemptId: string | null;
  reservationAt: string | null;
};
export type McqAttemptDocument = {
  _id: string;
  examId: string;
  examTitle: string;
  kind?: McqExamKind;
  batchId?: string | null;
  batchTitle?: string | null;
  studentName: string;
  studentId?: string;
  startedWithStudentId?: boolean;
  mobile: string;
  tokenHash: string;
  recoveryHash?: string;
  attemptNumber: number;
  status: "in-progress" | "submitted";
  startedAt: string;
  questionStartedAt: string;
  submittedAt: string | null;
  questions: McqQuestion[];
  answers: number[];
  questionTimesMs: number[];
  answeredCount: number;
  score: number;
  totalTimeMs: number;
  timingUnverified?: boolean;
};
export const mcqExamsCollection = () => database().collection<McqExamDocument>("mcq_exams");
export const mcqBatchesCollection = () => database().collection<McqBatchDocument>("mcq_batches");
export const mcqAccountsCollection = () => database().collection<McqAccountDocument>("mcq_accounts");
export const mcqAttemptsCollection = () => database().collection<McqAttemptDocument>("mcq_attempts");
export const mcqCodeCountersCollection = () =>
  database().collection<{ _id: string; value: number }>("mcq_short_code_counters");
export const mcqShareAliasesCollection = () =>
  database().collection<{ _id: string; examId: string }>("mcq_share_aliases");

export const mcqBatchLinksCollection = () =>
  database().collection<{ _id: string; batchId: string; examId: string; kind: McqExamKind; number: number }>("mcq_batch_links");

let indexes: Promise<unknown> | undefined;
export function ensureMcqIndexes() {
  indexes ??= (async () => {
    try {
      await mcqAccountsCollection().dropIndex("examId_1_mobile_1");
    } catch (error) {
      if (!error || typeof error !== "object" || !("code" in error) || ![26, 27].includes(Number(error.code))) throw error;
    }
    return Promise.all([
      mcqExamsCollection().createIndex({ slug: 1 }, { unique: true }),
      mcqExamsCollection().createIndex({ shortCode: 1 }, { unique: true, sparse: true }),
      mcqBatchesCollection().createIndex({ shortCode: 1 }, { unique: true, sparse: true }),
      mcqShareAliasesCollection().createIndex({ examId: 1 }, { unique: true }),
      mcqBatchLinksCollection().createIndex({ batchId: 1, examId: 1 }, { unique: true }),
      mcqExamsCollection().createIndex({ batchId: 1, createdAt: -1 }),
      mcqAccountsCollection().createIndex({ examId: 1, mobile: 1, batchId: 1 }, { unique: true }),
      mcqAccountsCollection().createIndex({ mobile: 1 }),
      mcqStudentProfilesCollection().createIndex({ numbers: 1 }, { unique: true }),
      mcqStudentIdsCollection().createIndex({ mobile: 1, name: 1 }, { unique: true }),
      mcqAttemptsCollection().createIndex({ examId: 1, status: 1, submittedAt: -1 }),
      mcqAttemptsCollection().createIndex({ status: 1, submittedAt: -1 }),
      mcqAttemptsCollection().createIndex({ batchId: 1, status: 1, submittedAt: -1 }),
      mcqAttemptsCollection().createIndex({ mobile: 1, batchId: 1 }),
      mcqAttemptsCollection().createIndex({ examId: 1, tokenHash: 1, startedAt: -1 }),
    ]);
  })().catch((error) => {
    indexes = undefined;
    throw error;
  });
  return indexes;
}
