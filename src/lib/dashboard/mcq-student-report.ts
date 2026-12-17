/*
|-----------------------------------------
| setting up mcq-student-report.ts for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
| @copyright: Toufiquer, 11 December, 2026
|-----------------------------------------
*/

/*
|-----------------------------------------
| Printable student assessment report
|-----------------------------------------
*/
import { marksheetLogo } from "./exam-marksheet";
import { MCQ_TYPES, mcqDate, mcqDuration, mcqQuestionMarks, type McqResult, type McqStudentReport } from "./mcq-exams";

export function studentReportAverage(report: McqStudentReport) {
  const scored = report.results.filter((result) => result.totalMarks > 0);
  return scored.length
    ? Math.round(
        (scored.reduce((sum, result) => sum + (result.score / result.totalMarks) * 100, 0) / scored.length) * 10,
      ) / 10
    : null;
}

/** Render Unicode text on canvas, with every completed attempt in a single PDF. */
export async function downloadMcqStudentReport(report: McqStudentReport, results: McqResult[]) {
  if (results.length !== report.results.length) throw new Error("Student results are incomplete.");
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

  function font(size: number, bold = false) {
    ctx.font = `${bold ? "bold " : ""}${size}px Arial, "Nirmala UI", sans-serif`;
  }
  function text(value: string, x: number, top: number, size = 20, bold = false, color = "#292524") {
    font(size, bold);
    ctx.fillStyle = color;
    ctx.fillText(value, x, top + size);
  }
  function wrap(value: string, maxWidth: number, size = 20, bold = false) {
    font(size, bold);
    const lines: string[] = [];
    for (const block of value.split(/\r?\n/)) {
      let line = "";
      for (const { segment } of new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(block)) {
        if (line && ctx.measureText(line + segment).width > maxWidth) {
          lines.push(line);
          line = "";
        }
        line += segment;
      }
      lines.push(line);
    }
    return lines;
  }
  function startPage() {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#a9541c";
    ctx.fillRect(0, 0, canvas.width, 8);
    const logoWidth = 165;
    ctx.drawImage(logo, margin, 36, logoWidth, Math.min(62, (logo.height / logo.width) * logoWidth));
    ctx.textAlign = "right";
    text("STUDENT PERFORMANCE", canvas.width - margin, 46, 21, true, "#9a4a1d");
    ctx.textAlign = "left";
    ctx.fillStyle = "#eadfca";
    ctx.fillRect(margin, 122, width, 2);
    y = 150;
  }
  function flushPage() {
    ctx.fillStyle = "#eadfca";
    ctx.fillRect(margin, 1640, width, 2);
    ctx.textAlign = "right";
    text(`Page ${page + 1}`, canvas.width - margin, 1657, 15, false, "#78716c");
    ctx.textAlign = "left";
    if (page) pdf.addPage();
    pdf.addImage(canvas.toDataURL("image/jpeg", 0.94), "JPEG", 0, 0, 210, 297);
    page++;
  }
  function space(height: number) {
    if (y + height > bottom) {
      flushPage();
      startPage();
    }
  }
  function paragraph(value: string, size = 20, bold = false, color = "#292524", indent = 0, background?: string) {
    const lineHeight = size + 9;
    for (const line of wrap(value, width - indent - (background ? 20 : 0), size, bold)) {
      space(lineHeight);
      if (background) {
        ctx.fillStyle = background;
        ctx.fillRect(margin + indent, y, width - indent, lineHeight);
      }
      text(line, margin + indent + (background ? 10 : 0), y, size, bold, color);
      y += lineHeight;
    }
  }

  startPage();
  paragraph(report.name, 36, true);
  paragraph(report.mobile, 20, false, "#78716c");
  y += 26;
  const average = studentReportAverage(report);
  const metrics = [
    ["COMPLETED ATTEMPTS", String(report.results.length)],
    ["TOTAL TIME", mcqDuration(report.results.reduce((sum, result) => sum + result.totalTimeMs, 0))],
    ["AVERAGE SCORE", average === null ? "—" : `${average}%`],
  ];
  ctx.fillStyle = "#faf4e9";
  ctx.fillRect(margin, y, width, 110);
  metrics.forEach(([label, value], index) => {
    const x = margin + 22 + (index * width) / 3;
    text(label, x, y + 20, 14, true, "#78716c");
    text(value, x, y + 50, 28, true, "#9a4a1d");
  });
  y += 145;
  paragraph("All results", 26, true);
  y += 12;
  if (!report.results.length) paragraph("No completed results yet.", 20, false, "#78716c");
  report.results.forEach((result, index) => {
    space(90);
    paragraph(`${index + 1}. ${result.examTitle}`, 21, true);
    paragraph(
      `${MCQ_TYPES[result.kind].label}  ·  Attempt ${result.attemptNumber}  ·  ${result.score} / ${result.totalMarks} marks  ·  ${mcqDuration(result.totalTimeMs)}`,
      17,
      false,
      "#78716c",
      24,
    );
    y += 17;
  });

  results.forEach((result, resultIndex) => {
    flushPage();
    startPage();
    paragraph(`${resultIndex + 1}. ${result.examTitle}`, 28, true);
    if (result.batchTitle) paragraph(result.batchTitle, 18, false, "#78716c");
    paragraph(`Attempt ${result.attemptNumber}  ·  ${mcqDate(result.submittedAt)}`, 17, false, "#78716c");
    y += 20;
    space(110);
    ctx.fillStyle = "#faf4e9";
    ctx.fillRect(margin, y, width, 96);
    const percentage = result.totalMarks ? Math.round((result.score / result.totalMarks) * 1000) / 10 : 0;
    const details = [
      ["MARKS", `${result.score} / ${result.totalMarks}`],
      ["SCORE", `${percentage}%`],
      ["TIME", mcqDuration(result.totalTimeMs)],
      ["QUESTIONS", String(result.questions.length)],
    ];
    details.forEach(([label, value], index) => {
      const x = margin + 18 + (index * width) / 4;
      text(label, x, y + 15, 14, true, "#78716c");
      text(value, x, y + 44, 24, true, "#9a4a1d");
    });
    y += 125;
    if (result.timingUnverified) paragraph("Timing is not reliable: answers were restored from an earlier version.", 15, false, "#78716c");
    paragraph("Questions and answers", 23, true);
    y += 16;
    result.questions.forEach((question, index) => {
      const selected = result.answers[index];
      const correct = selected === question.correctOptionIndex;
      space(110);
      ctx.fillStyle = "#f5f3f0";
      ctx.fillRect(margin, y, width, 32);
      text(`QUESTION ${index + 1}`, margin + 10, y + 6, 14, true);
      ctx.textAlign = "right";
      text(
        `${correct ? "Correct" : "Incorrect"}  ·  ${correct ? mcqQuestionMarks(question) : 0} / ${mcqQuestionMarks(question)} marks  ·  ${((result.questionTimesMs[index] ?? 0) / 1000).toFixed(2)}s`,
        canvas.width - margin - 10,
        y + 6,
        14,
        true,
        correct ? "#176849" : "#b32c29",
      );
      ctx.textAlign = "left";
      y += 42;
      paragraph(question.question, 19, true);
      y += 5;
      question.options.forEach((option, optionIndex) => {
        const isCorrect = optionIndex === question.correctOptionIndex;
        const isSelected = optionIndex === selected;
        const suffix = [isCorrect ? "Correct answer" : "", isSelected ? "Selected answer" : ""]
          .filter(Boolean)
          .join(" | ");
        paragraph(
          `${String.fromCharCode(65 + optionIndex)}. ${option}${suffix ? `  [${suffix}]` : ""}`,
          17,
          isCorrect,
          isCorrect ? "#176849" : isSelected ? "#b32c29" : "#292524",
          16,
          isCorrect ? "#eef8f1" : isSelected ? "#fff0ee" : undefined,
        );
        y += 3;
      });
      y += 20;
    });
  });
  flushPage();
  pdf.setProperties({ title: `${report.name} - Student performance`, author: "TestPrep Center" });
  pdf.save(`student-report-${report.mobile}.pdf`);
}
