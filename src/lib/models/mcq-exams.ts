/*
|-----------------------------------------
| setting up durable public MCQ exams, student quotas, and attempts
|-----------------------------------------
*/

import "server-only";

import type { McqBatch, McqExam, McqExamStatus, McqQuestion } from "@/lib/dashboard/mcq-exams";
import { database } from "@/lib/db";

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
  used: number;
  activeAttemptId: string | null;
  reservationAt: string | null;
};
export type McqAttemptDocument = {
  _id: string;
  examId: string;
  examTitle: string;
  studentName: string;
  mobile: string;
  tokenHash: string;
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
};
export const mcqExamsCollection = () => database().collection<McqExamDocument>("mcq_exams");
export const mcqBatchesCollection = () => database().collection<McqBatchDocument>("mcq_batches");
export const mcqAccountsCollection = () => database().collection<McqAccountDocument>("mcq_accounts");
export const mcqAttemptsCollection = () => database().collection<McqAttemptDocument>("mcq_attempts");
export const mcqCodeCountersCollection = () =>
  database().collection<{ _id: string; value: number }>("mcq_short_code_counters");

let indexes: Promise<unknown> | undefined;
export function ensureMcqIndexes() {
  indexes ??= Promise.all([
    mcqExamsCollection().createIndex({ slug: 1 }, { unique: true }),
    mcqExamsCollection().createIndex({ shortCode: 1 }, { unique: true, sparse: true }),
    mcqBatchesCollection().createIndex({ shortCode: 1 }, { unique: true, sparse: true }),
    mcqExamsCollection().createIndex({ batchId: 1, createdAt: -1 }),
    mcqAccountsCollection().createIndex({ examId: 1, mobile: 1 }, { unique: true }),
    mcqAttemptsCollection().createIndex({ examId: 1, status: 1, submittedAt: -1 }),
    mcqAttemptsCollection().createIndex({ status: 1, submittedAt: -1 }),
    mcqAttemptsCollection().createIndex({ examId: 1, tokenHash: 1, startedAt: -1 }),
  ]).catch((error) => {
    indexes = undefined;
    throw error;
  });
  return indexes;
}
