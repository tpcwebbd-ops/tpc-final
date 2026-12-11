/*
|-----------------------------------------
| setting up mcq-export.ts for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
| @copyright: Toufiquer, 11 December, 2026
|-----------------------------------------
*/

import { marksheetLogo } from "./exam-marksheet";
import { mcqDate, mcqDuration, mcqTotalMarks, type McqBatchSummary, type McqExam, type McqResult } from "./mcq-exams";

type Line = { text: string; heading?: boolean; muted?: boolean };

function examLines(exam: McqExam, answers: boolean): Line[] {
  const lines: Line[] = [
    { text: exam.title, heading: true },
    {
      text: `${exam.kind === "monthly" ? "Monthly test" : "Practice quiz"} · ${exam.status} · ${exam.questions.length} questions · ${mcqTotalMarks(exam.questions)} marks · ${exam.maxAttempts} attempts`,
      muted: true,
    },
    { text: `Assessment ID: ${exam.id} · Slug: ${exam.slug}` },
    { text: `Created: ${mcqDate(exam.createdAt)} · Updated: ${mcqDate(exam.updatedAt)} (BD)` },
    { text: `Assigned batch IDs: ${(exam.batchIds ?? (exam.batchId ? [exam.batchId] : [])).join(", ") || "None"}` },
  ];
  if (!exam.questions.length) lines.push({ text: "No questions have been added." });
  exam.questions.forEach((question, index) => {
    lines.push({ text: `${index + 1}. ${question.question} (${question.marks ?? 2} marks)`, heading: true });
    if (answers) {
      lines.push({
        text: `Answer: ${String.fromCharCode(65 + question.correctOptionIndex)}. ${question.options[question.correctOptionIndex] ?? "Unavailable"}`,
      });
    } else {
      question.options.forEach((option, optionIndex) =>
        lines.push({ text: `   ${String.fromCharCode(65 + optionIndex)}. ${option}` }),
      );
    }
  });
  return lines;
}

function resultLines(result: McqResult): Line[] {
  const lines: Line[] = [
    { text: `${result.studentName} · ${result.mobile}`, heading: true },
    {
      text: `${result.examTitle} · Attempt ${result.attemptNumber} · ${result.score}/${result.totalMarks} marks · ${mcqDuration(result.totalTimeMs)}`,
    },
    {
      text: `Started: ${mcqDate(result.startedAt)} · Submitted: ${mcqDate(result.submittedAt)} (BD) · Result ID: ${result.id}`,
      muted: true,
    },
  ];
  result.questions.forEach((question, index) => {
    const selected = result.answers[index];
    lines.push({ text: `${index + 1}. ${question.question} (${question.marks ?? 1} marks)` });
    question.options.forEach((option, optionIndex) =>
      lines.push({ text: `   ${String.fromCharCode(65 + optionIndex)}. ${option}` }),
    );
    lines.push({
      text: `Selected: ${selected >= 0 && selected < question.options.length ? `${String.fromCharCode(65 + selected)}. ${question.options[selected]}` : "Unanswered"} · Correct: ${String.fromCharCode(65 + question.correctOptionIndex)}. ${question.options[question.correctOptionIndex] ?? "Unavailable"} · Time: ${mcqDuration(result.questionTimesMs[index] ?? 0)}`,
    });
  });
  return lines;
}

async function renderPdf(title: string, filename: string, lines: Line[]) {
  const [{ jsPDF }, logo] = await Promise.all([import("jspdf"), marksheetLogo(), document.fonts.ready]);
  const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });
  const canvas = document.createElement("canvas");
  canvas.width = 1240;
  canvas.height = 1754;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("PDF rendering is unavailable in this browser.");
  const ctx = context;
  const margin = 76,
    width = canvas.width - margin * 2,
    bottom = 1610;
  let y = 0,
    page = 0;
  const text = (value: string, x: number, top: number, size: number, bold = false, color = "#292524") => {
    ctx.font = `${bold ? "bold " : ""}${size}px Arial, "Nirmala UI", sans-serif`;
    ctx.fillStyle = color;
    ctx.fillText(value, x, top + size);
  };
  function start() {
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#a9541c";
    ctx.fillRect(0, 0, canvas.width, 8);
    ctx.drawImage(logo, margin, 36, 165, Math.min(62, (logo.height / logo.width) * 165));
    ctx.textAlign = "right";
    text("TESTPREP CENTER · ASSESSMENTS", canvas.width - margin, 48, 17, true, "#9a4a1d");
    ctx.textAlign = "left";
    ctx.fillStyle = "#eadfca";
    ctx.fillRect(margin, 122, width, 2);
    y = 150;
  }
  function flush() {
    ctx.fillStyle = "#eadfca";
    ctx.fillRect(margin, 1640, width, 2);
    text(`Generated ${mcqDate(new Date().toISOString())} (BD)`, margin, 1657, 15, false, "#78716c");
    ctx.textAlign = "right";
    text(`Page ${page + 1}`, canvas.width - margin, 1657, 15, false, "#78716c");
    ctx.textAlign = "left";
    if (page) pdf.addPage();
    pdf.addImage(canvas.toDataURL("image/jpeg", 0.94), "JPEG", 0, 0, 210, 297);
    page++;
  }
  start();
  for (const entry of [{ text: title, heading: true }, ...lines]) {
    const size = entry.heading ? 24 : 20;
    ctx.font = `${entry.heading ? "bold " : ""}${size}px Arial, "Nirmala UI", sans-serif`;
    let line = "";
    const wrapped: string[] = [];
    for (const { segment } of new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(entry.text)) {
      if (segment === "\n" || (line && ctx.measureText(line + segment).width > width)) {
        wrapped.push(line);
        line = segment === "\n" ? "" : segment;
      } else line += segment;
    }
    if (line || !wrapped.length) wrapped.push(line);
    for (const part of wrapped) {
      if (y + size + 12 > bottom) {
        flush();
        start();
      }
      text(part, margin, y, size, entry.heading, entry.muted ? "#78716c" : "#292524");
      y += size + 9;
    }
    y += entry.heading ? 13 : 6;
  }
  flush();
  pdf.save(filename);
}

function safeName(name: string) {
  return (
    name
      .replace(/[\\/:*?"<>|\x00-\x1f]/g, "-")
      .trim()
      .slice(0, 100) || "assessment"
  );
}

export function downloadMcqExamPdf(exam: McqExam, answers: boolean) {
  return renderPdf(
    answers ? "Answer key" : "Question paper",
    `${safeName(exam.title)}-${answers ? "answers" : "questions"}.pdf`,
    examLines(exam, answers),
  );
}

export function downloadMcqBatchPdf(batch: McqBatchSummary, exams: McqExam[], results: McqResult[]) {
  const lines: Line[] = [
    { text: batch.title, heading: true },
    {
      text: `Batch ID: ${batch.id} · Created: ${mcqDate(batch.createdAt)} · Updated: ${mcqDate(batch.updatedAt)} (BD)`,
    },
    {
      text: `${batch.students} participants · ${batch.completedAttempts} completed attempts · ${exams.length} assigned assessments`,
    },
    {
      text: `Top performer: ${batch.topStudent ? `${batch.topStudent.name} (${batch.topStudent.average}%)` : "No results yet"}`,
    },
    { text: "Results belong to assessments and are shared across all assigned batches.", muted: true },
    { text: "ASSIGNED ASSESSMENTS AND ANSWER KEYS", heading: true },
  ];
  if (!exams.length) lines.push({ text: "No assessments assigned." });
  for (const exam of exams) {
    lines.push(...examLines(exam, false), { text: "Answer key", heading: true });
    exam.questions.forEach((q, i) =>
      lines.push({
        text: `${i + 1}. ${String.fromCharCode(65 + q.correctOptionIndex)}. ${q.options[q.correctOptionIndex] ?? "Unavailable"}`,
      }),
    );
  }
  lines.push({ text: "ALL COMPLETED RESULTS AND ANSWER REVIEWS", heading: true });
  if (!results.length) lines.push({ text: "No completed results yet." });
  results.forEach((result) => lines.push(...resultLines(result)));
  return renderPdf("Batch report", `${safeName(batch.title)}-batch-report.pdf`, lines);
}
