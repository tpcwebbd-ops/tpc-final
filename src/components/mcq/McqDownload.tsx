/*
|-----------------------------------------
| setting up McqDownload.tsx for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
| @copyright: Toufiquer, 11 December, 2026
|-----------------------------------------
*/

"use client";

import { Download, LoaderCircle } from "lucide-react";
import { useState } from "react";

import { toast } from "@/components/ui/global-toast";
import type { McqBatchSummary, McqResult } from "@/lib/dashboard/mcq-exams";
import { downloadMcqBatchPdf, downloadMcqExamPdf } from "@/lib/dashboard/mcq-export";
import {
  useLazyGetMcqExamQuery,
  useLazyGetMcqQuizOptionsQuery,
  useLazyGetMcqResultsQuery,
  useLazyGetMcqResultQuery,
} from "@/redux/features/dashboard/mcq-exams/mcqExamsSlice";

import { mcqApiError } from "./mcq-ui";

export function McqExamDownload({ id, answers }: { id: string; answers: boolean }) {
  const [loadExam] = useLazyGetMcqExamQuery();
  const [busy, setBusy] = useState(false);
  async function download() {
    setBusy(true);
    try {
      const exam = await loadExam(id, true).unwrap();
      await downloadMcqExamPdf(exam, answers);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : mcqApiError(error));
    } finally {
      setBusy(false);
    }
  }
  return (
    <button className="secondary-button" disabled={busy} onClick={() => void download()} type="button">
      {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}{" "}
      {answers ? "Answers PDF" : "Questions PDF"}
    </button>
  );
}

export function McqBatchDownload({ batch }: { batch: McqBatchSummary }) {
  const [loadOptions] = useLazyGetMcqQuizOptionsQuery();
  const [loadExam] = useLazyGetMcqExamQuery();
  const [loadResults] = useLazyGetMcqResultsQuery();
  const [loadResult] = useLazyGetMcqResultQuery();
  const [busy, setBusy] = useState(false);
  async function download() {
    setBusy(true);
    try {
      const options = await loadOptions(undefined, true).unwrap();
      const assigned = options.filter((q) => (q.batchIds ?? (q.batchId ? [q.batchId] : [])).includes(batch.id));
      // Limit concurrent requests to avoid overwhelming the server for large batches.
      const exams = [];
      for (let i = 0; i < assigned.length; i += 5)
        exams.push(...(await Promise.all(assigned.slice(i, i + 5).map((q) => loadExam(q.id, true).unwrap()))));
      const first = await loadResults({ batchId: batch.id, page: 1 }).unwrap();
      const attempts = [...first.items];
      for (let page = 2; page <= Math.ceil(first.total / 50); page++) {
        attempts.push(...(await loadResults({ batchId: batch.id, page }).unwrap()).items);
      }
      const results: McqResult[] = [];
      for (let i = 0; i < attempts.length; i += 5) {
        results.push(
          ...(await Promise.all(
            attempts
              .slice(i, i + 5)
              .map((attempt) => loadResult({ id: attempt.examId, attemptId: attempt.id }).unwrap()),
          )),
        );
      }
      await downloadMcqBatchPdf(batch, exams, results);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : mcqApiError(error));
    } finally {
      setBusy(false);
    }
  }
  return (
    <button className="secondary-button" disabled={busy} onClick={() => void download()} type="button">
      {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}{" "}
      {busy ? "Preparing PDF…" : "Download batch PDF"}
    </button>
  );
}
