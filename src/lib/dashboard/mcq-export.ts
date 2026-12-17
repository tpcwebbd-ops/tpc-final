/*
|-----------------------------------------
| setting up mcq-export.ts for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
| @copyright: Toufiquer, 11 December, 2026
|-----------------------------------------
*/

import { marksheetLogo } from "./exam-marksheet";
import {
  MCQ_TYPES,
  mcqDate,
  mcqDuration,
  mcqQuestionMarks,
  mcqTotalMarks,
  type McqBatchSummary,
  type McqExam,
  type McqResult,
} from "./mcq-exams";

type Line = { text: string; heading?: boolean; muted?: boolean };

function examLines(exam: McqExam, answers: boolean): Line[] {
  const lines: Line[] = [
    { text: exam.title, heading: true },
    {
      text: `${MCQ_TYPES[exam.kind ?? "practice"].label} · ${exam.status} · ${exam.questions.length} questions · ${mcqTotalMarks(exam.questions)} marks · ${exam.maxAttempts} attempts`,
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
  if (result.timingUnverified) lines.push({ text: "Timing is not reliable: answers were restored from an earlier version.", muted: true });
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

async function renderPracticePdf(exam: McqExam, filename: string, answers: boolean) {
  const [{ jsPDF }, logo] = await Promise.all([import("jspdf"), marksheetLogo(), document.fonts.ready]);
  const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });
  const canvas = document.createElement("canvas");
  canvas.width = 1240;
  canvas.height = 1754;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("PDF rendering is unavailable in this browser.");
  const ctx = context;
  const margin = 76;
  const width = canvas.width - margin * 2;
  const bottom = 1610;
  const family = '"Times New Roman", "Nirmala UI", serif';
  const date = new Date().toLocaleDateString("en-GB", { timeZone: "Asia/Dhaka" });
  let y = 0;
  let page = 0;

  function setFont(size: number, bold = false) {
    ctx.font = `${bold ? "bold " : ""}${size}px ${family}`;
  }
  function text(value: string, x: number, top: number, size: number, bold = false, color = "#292524") {
    setFont(size, bold);
    ctx.fillStyle = color;
    ctx.fillText(value, x, top + size);
  }
  function wrap(value: string, maxWidth: number, size: number, bold = false) {
    setFont(size, bold);
    const lines: string[] = [];
    let line = "";
    for (const { segment } of new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(value)) {
      if (segment === "\n") {
        lines.push(line.trimEnd());
        line = "";
      } else if (line && ctx.measureText(line + segment).width > maxWidth) {
        const lastSpace = line.lastIndexOf(" ");
        if (lastSpace > 0) {
          lines.push(line.slice(0, lastSpace));
          line = line.slice(lastSpace + 1) + segment;
        } else {
          lines.push(line);
          line = segment;
        }
      } else {
        line += segment;
      }
    }
    if (line || !lines.length) lines.push(line.trimEnd());
    return lines;
  }
  function start() {
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#a9541c";
    ctx.fillRect(0, 0, canvas.width, 8);
    ctx.drawImage(logo, margin, 42, 165, Math.min(62, (logo.height / logo.width) * 165));
    ctx.textAlign = "right";
    text(MCQ_TYPES[exam.kind ?? "practice"].title.toUpperCase(), canvas.width - margin, 34, 25, true, "#9a4a1d");
    text(`Date: ${date}`, canvas.width - margin, 68, 19, false, "#57534e");
    const titleLines = wrap(`${answers ? "Answer key" : "Question paper"}: ${exam.title}`, width - 240, 24, true);
    titleLines.forEach((line, index) => text(line, canvas.width - margin, 99 + index * 30, 24, true));
    ctx.textAlign = "left";
    const headerBottom = Math.max(155, 105 + titleLines.length * 30);
    ctx.fillStyle = "#eadfca";
    ctx.fillRect(margin, headerBottom, width, 2);
    y = headerBottom + 27;
    if (page === 0) {
      if (!answers) {
        text("Name: __________________________________", margin, y, 22);
        text("Mobile: __________________________", margin + 570, y, 22);
        y += 43;
      }
      const marks = exam.questions.map(mcqQuestionMarks);
      const uniform = marks.length > 0 && marks.every((value) => value === marks[0]);
      text(`Marks per question: ${uniform ? marks[0] : marks.length ? "Varies" : "—"}`, margin, y, 21, true);
      ctx.textAlign = "right";
      text(
        `Total questions: ${marks.length}    |    Total marks: ${mcqTotalMarks(exam.questions)}`,
        canvas.width - margin,
        y,
        21,
        true,
      );
      ctx.textAlign = "left";
      y += 54;
      ctx.fillStyle = "#eadfca";
      ctx.fillRect(margin, y - 15, width, 1);
    }
  }
  function flush() {
    ctx.fillStyle = "#eadfca";
    ctx.fillRect(margin, 1640, width, 2);
    ctx.textAlign = "right";
    text(`Page ${page + 1}`, canvas.width - margin, 1655, 17, false, "#78716c");
    ctx.textAlign = "left";
    if (page) pdf.addPage();
    pdf.addImage(canvas.toDataURL("image/jpeg", 0.94), "JPEG", 0, 0, 210, 297);
    page++;
  }
  function ensureSpace(height: number) {
    if (y + height > bottom) {
      flush();
      start();
    }
  }
  function drawLines(lines: string[], x: number, size: number, bold: boolean, lineHeight: number) {
    for (const line of lines) {
      ensureSpace(lineHeight);
      text(line, x, y, size, bold);
      y += lineHeight;
    }
  }

  start();
  if (!exam.questions.length) text("No questions have been added.", margin, y, 23);
  exam.questions.forEach((question, index) => {
    const questionLines = wrap(`${index + 1}. ${question.question}`, width, 24, true);
    const options = answers
      ? [
          wrap(
            `Answer: ${String.fromCharCode(65 + question.correctOptionIndex)}. ${question.options[question.correctOptionIndex] ?? "Unavailable"}`,
            width - 34,
            22,
          ),
        ]
      : question.options.map((option, optionIndex) =>
          wrap(`${String.fromCharCode(65 + optionIndex)}. ${option}`, width - 34, 22),
        );
    const blockHeight = questionLines.length * 33 + 6 + options.reduce((sum, lines) => sum + lines.length * 31, 0);
    // Keep ordinary questions and their options together, but allow long ones to span pages.
    ensureSpace(blockHeight <= 1100 ? blockHeight : Math.min(questionLines.length, 2) * 33 + 34);
    drawLines(questionLines, margin, 24, true, 33);
    y += 6;
    options.forEach((lines) => drawLines(lines, margin + 34, 22, false, 31));
    y += 22;
  });
  flush();
  pdf.save(filename);
}

export function downloadMcqExamPdf(exam: McqExam, answers: boolean) {
  if (exam.kind !== "monthly")
    return renderPracticePdf(exam, `${safeName(exam.title)}-${answers ? "answers" : "questions"}.pdf`, answers);
  return renderPdf(
    answers ? "Answer key" : "Question paper",
    `${safeName(exam.title)}-${answers ? "answers" : "questions"}.pdf`,
    examLines(exam, answers),
  );
}

export async function downloadMcqBatchPdf(batch: McqBatchSummary, exams: McqExam[], results: McqResult[]) {
  const [{ jsPDF }, logo] = await Promise.all([import("jspdf"), marksheetLogo(), document.fonts.ready]);
  const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });
  const canvas = document.createElement("canvas");
  canvas.width = 1240;
  canvas.height = 1754;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("PDF rendering is unavailable in this browser.");

  const margin = 76;
  const width = canvas.width - 2 * margin;
  const bottom = 1595;
  const generated = mcqDate(new Date().toISOString());
  let y = 0;
  let page = 0;
  let section = "";

  function font(size: number, bold = false) {
    ctx!.font = `${bold ? "bold " : ""}${size}px Arial, "Nirmala UI", sans-serif`;
  }
  function text(value: string, x: number, top: number, size: number, bold = false, color = "#292524") {
    font(size, bold);
    ctx!.fillStyle = color;
    ctx!.fillText(value, x, top + size);
  }
  function wrap(value: string, maxWidth: number, size: number, bold = false) {
    font(size, bold);
    const lines: string[] = [];
    let line = "";
    for (const { segment } of new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(value)) {
      if (segment === "\n" || (line && ctx!.measureText(line + segment).width > maxWidth)) {
        if (segment !== "\n" && line.lastIndexOf(" ") > 0) {
          const split = line.lastIndexOf(" ");
          lines.push(line.slice(0, split));
          line = line.slice(split + 1) + segment;
        } else {
          lines.push(line);
          line = segment === "\n" ? "" : segment;
        }
      } else line += segment;
    }
    if (line || !lines.length) lines.push(line);
    return lines;
  }
  function start() {
    ctx!.fillStyle = "#ffffff";
    ctx!.fillRect(0, 0, canvas.width, canvas.height);
    ctx!.fillStyle = "#a9541c";
    ctx!.fillRect(0, 0, canvas.width, 9);
    ctx!.drawImage(logo, margin, 40, 165, Math.min(62, (logo.height / logo.width) * 165));
    ctx!.textAlign = "right";
    text("BATCH REPORT", canvas.width - margin, 48, 20, true, "#9a4a1d");
    ctx!.textAlign = "left";
    ctx!.fillStyle = "#eadfca";
    ctx!.fillRect(margin, 123, width, 2);
    y = 160;
    if (section) {
      text(section.toUpperCase(), margin, y, 18, true, "#a9541c");
      y += 44;
    }
  }
  function flush() {
    ctx!.fillStyle = "#eadfca";
    ctx!.fillRect(margin, 1640, width, 2);
    text(`Generated ${generated} (BD)`, margin, 1657, 15, false, "#78716c");
    ctx!.textAlign = "right";
    text(`Page ${page + 1}`, canvas.width - margin, 1657, 15, false, "#78716c");
    ctx!.textAlign = "left";
    if (page) pdf.addPage();
    pdf.addImage(canvas.toDataURL("image/jpeg", 0.94), "JPEG", 0, 0, 210, 297);
    page++;
  }
  function nextSection(name: string) {
    flush();
    section = name;
    start();
  }
  function ensure(height: number) {
    if (y + height > bottom) {
      flush();
      start();
    }
  }
  function paragraph(value: string, options: { size?: number; bold?: boolean; color?: string; indent?: number; gap?: number } = {}) {
    const { size = 21, bold = false, color = "#292524", indent = 0, gap = 12 } = options;
    const lines = wrap(value, width - indent, size, bold);
    const lineHeight = size + 11;
    // Keep short entries together; very long questions can continue onto another page.
    ensure(Math.min(lines.length * lineHeight + gap, lineHeight * 2));
    for (const line of lines) {
      ensure(lineHeight);
      text(line, margin + indent, y, size, bold, color);
      y += lineHeight;
    }
    y += gap;
  }
  function heading(value: string) {
    ensure(100);
    paragraph(value, { size: 27, bold: true, gap: 19 });
  }

  start();
  text("MCQ ASSESSMENTS", margin, y + 60, 21, true, "#a9541c");
  y += 110;
  paragraph("Batch report", { size: 48, bold: true, gap: 20 });
  paragraph(batch.title, { size: 34, bold: true, gap: 65 });
  ctx.fillStyle = "#faf6f0";
  ctx.fillRect(margin, y, width, 300);
  y += 38;
  paragraph(`Batch ID: ${batch.id}`, { indent: 30, size: 22, gap: 18 });
  paragraph(`Created: ${mcqDate(batch.createdAt)} (BD)`, { indent: 30, size: 22, gap: 18 });
  paragraph(`Updated: ${mcqDate(batch.updatedAt)} (BD)`, { indent: 30, size: 22, gap: 18 });
  paragraph(`Report generated: ${generated} (BD)`, { indent: 30, size: 22 });

  nextSection("Summary");
  heading("Batch summary");
  const submitters = new Set(results.map((result) => result.mobile)).size;
  paragraph(`Assigned assessments: ${exams.length}    |    Questions: ${exams.reduce((sum, exam) => sum + exam.questions.length, 0)}`, { bold: true });
  paragraph(`Students submitted: ${submitters}    |    Completed submissions: ${results.length}`, { bold: true });
  paragraph(`Top performer: ${batch.topStudent ? `${batch.topStudent.name} (${batch.topStudent.average}%)` : "No results yet"}`, { gap: 8 });
  paragraph("Each submission is listed separately, including repeat attempts.", { size: 18, color: "#78716c", gap: 30 });
  heading("Student submissions and scores");
  if (!results.length) paragraph("No completed submissions yet.", { color: "#78716c" });
  results.forEach((result, index) => {
    ensure(105);
    paragraph(`${index + 1}. ${result.studentName}  |  ${result.mobile}`, { bold: true, gap: 3 });
    paragraph(`${result.examTitle}  |  Attempt ${result.attemptNumber}  |  Score: ${result.score} / ${result.totalMarks}`, { indent: 22, size: 19, gap: 4 });
    paragraph(`Submitted: ${mcqDate(result.submittedAt)} (BD)`, { indent: 22, size: 18, color: "#78716c", gap: 18 });
  });

  nextSection("Questions");
  heading("Assigned assessments and questions");
  if (!exams.length) paragraph("No assessments assigned.", { color: "#78716c" });
  exams.forEach((exam) => {
    heading(exam.title);
    paragraph(`${MCQ_TYPES[exam.kind ?? "practice"].label}  |  ${exam.questions.length} questions  |  ${mcqTotalMarks(exam.questions)} marks  |  ${exam.status}`, { size: 19, color: "#78716c", gap: 20 });
    if (!exam.questions.length) paragraph("No questions have been added.", { color: "#78716c" });
    exam.questions.forEach((question, index) => {
      paragraph(`${index + 1}. ${question.question} (${mcqQuestionMarks(question)} marks)`, { bold: true, gap: 6 });
      question.options.forEach((option, optionIndex) =>
        paragraph(`${String.fromCharCode(65 + optionIndex)}. ${option}`, { indent: 28, gap: 2 }),
      );
      y += 16;
    });
  });

  nextSection("Answer keys");
  heading("Answers to assigned assessments");
  if (!exams.length) paragraph("No assessments assigned.", { color: "#78716c" });
  exams.forEach((exam) => {
    heading(exam.title);
    if (!exam.questions.length) paragraph("No questions have been added.", { color: "#78716c" });
    exam.questions.forEach((question, index) =>
      paragraph(`${index + 1}. ${String.fromCharCode(65 + question.correctOptionIndex)}. ${question.options[question.correctOptionIndex] ?? "Unavailable"}`),
    );
  });

  nextSection("Submission reviews");
  heading("Completed results and answer reviews");
  if (!results.length) paragraph("No completed results yet.", { color: "#78716c" });
  results.forEach((result) => {
    resultLines(result).forEach((line) =>
      paragraph(line.text, { bold: line.heading, color: line.muted ? "#78716c" : "#292524", gap: line.heading ? 14 : 6 }),
    );
    y += 24;
  });
  flush();
  pdf.save(`${safeName(batch.title)}-batch-report.pdf`);
}
