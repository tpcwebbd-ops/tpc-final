/*
|-----------------------------------------
| setting up practice quiz questions import from a PDF
|-----------------------------------------
*/
"use client";


import { Dialog } from "@base-ui/react/dialog";
import { Copy, Download, FileUp, X } from "lucide-react";
import { useRef, useState, type ChangeEvent } from "react";

import { LoadingState } from "@/components/ui/loading-state";
import { MCQ_TYPES, type McqExamKind, type McqQuestion } from "@/lib/dashboard/mcq-exams";
import { createMcqDemoPdf, MCQ_PDF_REQUIREMENTS } from "@/lib/dashboard/mcq-pdf-demo";
import { parseMcqPdfText, pdfItemsToText } from "@/lib/dashboard/mcq-pdf-import";

async function downloadDemo(kind: McqExamKind) {
  const { title, path } = MCQ_TYPES[kind];
  (await createMcqDemoPdf(title)).save(`${path}-demo.pdf`);
}

async function extractPdf(file: File) {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
  const task = pdfjs.getDocument({ data: await file.arrayBuffer() });
  try {
    const pdf = await task.promise;
    if (pdf.numPages > 100) throw new Error("The PDF must have at most 100 pages.");
    const pages: string[] = [];
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();
      const text = pdfItemsToText(content.items);
      if (!text.trim()) throw new Error(`Page ${pageNumber} has no readable text. Scanned pages cannot be imported.`);
      pages.push(text);
      page.cleanup();
    }
    return parseMcqPdfText(pages.join("\n"));
  } finally {
    await task.destroy();
  }
}

export default function McqPdfImportDialog({
  kind,
  onClose,
  onStart,
}: {
  kind: McqExamKind;
  onClose: () => void;
  onStart: (questions: McqQuestion[]) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  async function copyRequirements() {
    setCopied(false);
    setError("");
    try {
      await navigator.clipboard.writeText(MCQ_PDF_REQUIREMENTS);
      setCopied(true);
    } catch {
      setError("Could not copy the requirements. Please check your browser's clipboard permissions and try again.");
    }
  }

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".pdf") || file.size > 10 * 1024 * 1024) {
      setError("Choose a PDF file no larger than 10 MB.");
      return;
    }
    setError("");
    setBusy(true);
    try {
      onStart(await extractPdf(file));
    } catch (cause) {
      setError(
        cause instanceof Error && /Question |No questions|at most|Unexpected text|Page \d+/.test(cause.message)
          ? cause.message
          : "Could not read this PDF. Make sure it is a valid, unprotected text-based PDF.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-[70] bg-stone-950/50 backdrop-blur-sm" />
        <Dialog.Popup className="fixed left-1/2 top-1/2 z-[80] max-h-[calc(100vh-2rem)] w-[calc(100%-2rem)] max-w-3xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xm border border-[#eadfca] bg-white p-6 shadow-2xl outline-none">
          <div className="flex items-start justify-between gap-4">
            <Dialog.Title className="text-xl font-semibold text-stone-900">Create a {MCQ_TYPES[kind].action}</Dialog.Title>
            <Dialog.Close
              aria-label="Close"
              className="rounded-xm p-1 text-stone-500 transition hover:bg-amber-50 hover:text-amber-800 disabled:opacity-60"
              disabled={busy}
            >
              <X className="h-5 w-5" />
            </Dialog.Close>
          </div>
          <input
            ref={input}
            accept="application/pdf,.pdf"
            className="sr-only"
            onChange={(event) => void upload(event)}
            tabIndex={-1}
            type="file"
          />
          <button
            className="mt-5 flex min-h-32 w-full flex-col items-center justify-center gap-2 rounded-xm border-2 border-dashed border-amber-400 bg-amber-50 px-5 py-6 text-center font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-60"
            disabled={busy}
            onClick={() => input.current?.click()}
            type="button"
          >
            <FileUp className="h-7 w-7" />
            {busy ? "Reading PDF..." : "Upload PDF with questions"}
            <span className="text-xs font-normal text-stone-600">Text-based PDF, up to 10 MB and 200 questions</span>
          </button>
          <Dialog.Description className="mt-3 text-xs text-stone-500">
            Scanned PDFs are not supported. Review imported questions and answers before saving.
          </Dialog.Description>
          {error && (
            <p className="mt-3 text-sm text-red-700" role="alert">
              {error}
            </p>
          )}
          <p aria-live="polite" className="text-xs text-emerald-700" role="status">
            {copied ? "Requirements copied. Paste them into your AI chat with your PDF." : ""}
          </p>
          <div className="mt-5 flex flex-wrap justify-end gap-2">
            <button className="secondary-button" disabled={busy} onClick={() => onStart([])} type="button">
              Start without PDF
            </button>
            <button
              className="secondary-button"
              disabled={busy}
              onClick={() =>
                void downloadDemo(kind).catch(() => setError("Could not download the demo PDF. Please try again."))
              }
              type="button"
            >
              <Download className="h-4 w-4" /> Download demo PDF
            </button>
            <button className="secondary-button" disabled={busy} onClick={() => void copyRequirements()} type="button">
              <Copy className="h-4 w-4" /> Copy Requirements
            </button>
            <button className="secondary-button" disabled={busy} onClick={onClose} type="button">
              Cancel
            </button>
          </div>
        </Dialog.Popup>
        {busy && <LoadingState label="Reading PDF" overlay />}
      </Dialog.Portal>
    </Dialog.Root>
  );
}
