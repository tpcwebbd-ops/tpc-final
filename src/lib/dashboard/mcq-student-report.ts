/*
|-----------------------------------------
| setting up a printable student assessment report
|-----------------------------------------
*/
import { marksheetLogo } from "./exam-marksheet";
import { mcqDate, mcqDuration, type McqStudentReport } from "./mcq-exams";

export function studentReportAverage(report: McqStudentReport) {
  const scored = report.results.filter((result) => result.totalMarks > 0);
  return scored.length
    ? Math.round(
        (scored.reduce((sum, result) => sum + (result.score / result.totalMarks) * 100, 0) / scored.length) * 10,
      ) / 10
    : null;
}

/** Render text through canvas for the same Unicode support as the individual marksheet. */
export async function downloadMcqStudentReport(report: McqStudentReport) {
  const [{ jsPDF }, logo] = await Promise.all([import("jspdf"), marksheetLogo(), document.fonts.ready]);
  const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });
  const canvas = document.createElement("canvas");
  canvas.width = 1240;
  canvas.height = 1754;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("PDF rendering is unavailable in this browser.");
  const margin = 76,
    width = canvas.width - margin * 2,
    bottom = 1610;
  let y = 0,
    page = 0;
  function text(value: string, x: number, top: number, size = 20, bold = false, color = "#292524") {
    ctx!.font = `${bold ? "bold " : ""}${size}px Arial, "Nirmala UI", sans-serif`;
    ctx!.fillStyle = color;
    ctx!.fillText(value, x, top + size);
  }
  function wrap(value: string, maxWidth: number, size = 21, bold = false) {
    ctx!.font = `${bold ? "bold " : ""}${size}px Arial, "Nirmala UI", sans-serif`;
    const lines: string[] = [];
    let line = "";
    for (const { segment } of new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(value)) {
      if (segment === "\n" || (line && ctx!.measureText(line + segment).width > maxWidth)) {
        lines.push(line);
        line = segment === "\n" ? "" : segment;
      } else line += segment;
    }
    if (line || !lines.length) lines.push(line);
    return lines;
  }
  function start() {
    ctx!.fillStyle = "#ffffff";
    ctx!.fillRect(0, 0, canvas.width, canvas.height);
    ctx!.fillStyle = "#a9541c";
    ctx!.fillRect(0, 0, canvas.width, 8);
    const logoWidth = 165;
    ctx!.drawImage(logo, margin, 36, logoWidth, Math.min(62, (logo.height / logo.width) * logoWidth));
    ctx!.textAlign = "right";
    text("STUDENT PERFORMANCE REPORT", canvas.width - margin, 38, 21, true, "#9a4a1d");
    text("TestPrep Center · Assessment record", canvas.width - margin, 70, 15, false, "#78716c");
    ctx!.textAlign = "left";
    ctx!.fillStyle = "#eadfca";
    ctx!.fillRect(margin, 122, width, 2);
    y = 150;
  }
  function flush() {
    ctx!.fillStyle = "#eadfca";
    ctx!.fillRect(margin, 1640, width, 2);
    text(
      `${report.mobile}  ·  Generated ${mcqDate(new Date().toISOString())} (BD)`,
      margin,
      1657,
      15,
      false,
      "#78716c",
    );
    ctx!.textAlign = "right";
    text(`Page ${page + 1}`, canvas.width - margin, 1657, 15, false, "#78716c");
    ctx!.textAlign = "left";
    if (page) pdf.addPage();
    pdf.addImage(canvas.toDataURL("image/jpeg", 0.94), "JPEG", 0, 0, 210, 297);
    page++;
  }
  function space(height: number) {
    if (y + height > bottom) {
      flush();
      start();
      text("RESULTS · CONTINUED", margin, y, 17, true, "#a9541c");
      y += 40;
    }
  }
  start();
  text("STUDENT REPORT", margin, y, 16, true, "#a9541c");
  y += 30;
  for (const line of wrap(report.name, width, 34, true)) {
    space(45);
    text(line, margin, y, 34, true);
    y += 44;
  }
  text(`Mobile: ${report.mobile}`, margin, y, 20, false, "#78716c");
  y += 55;
  const avg = studentReportAverage(report);
  const metrics = [
    ["COMPLETED ATTEMPTS", String(report.results.length)],
    ["ASSESSMENTS", String(new Set(report.results.map((r) => r.examId)).size)],
    ["AVERAGE SCORE", avg === null ? "—" : `${avg}%`],
  ];
  ctx.fillStyle = "#faf4e9";
  ctx.fillRect(margin, y, width, 115);
  metrics.forEach(([label, value], index) => {
    const x = margin + 22 + (index * width) / 3;
    text(label, x, y + 20, 14, true, "#78716c");
    text(value, x, y + 50, 30, true, "#9a4a1d");
  });
  y += 140;
  text("All completed results", margin, y, 25, true);
  y += 38;
  text("Average is calculated across all completed attempts.", margin, y, 16, false, "#78716c");
  y += 45;
  if (!report.results.length) text("No completed results yet.", margin, y, 20, false, "#78716c");
  for (const result of report.results) {
    const lines = wrap(result.examTitle, width - 48, 22, true);
    // Very long titles flow across pages without dropping any result.
    space(100);
    ctx.fillStyle = "#f8f4ed";
    ctx.fillRect(margin, y, width, 4);
    y += 16;
    for (const line of lines) {
      space(33);
      text(line, margin + 16, y, 22, true);
      y += 30;
    }
    space(68);
    text(
      `${result.kind === "monthly" ? "Monthly test" : "Practice quiz"}  ·  ${result.batchTitle ?? "Batch not recorded"} | Attempt ${result.attemptNumber}  ·  ${mcqDate(result.submittedAt)} (BD)`,
      margin + 16,
      y,
      16,
      false,
      "#78716c",
    );
    y += 27;
    const percent = result.totalMarks ? Math.round((result.score / result.totalMarks) * 1000) / 10 : 0;
    text(
      `${result.score} / ${result.totalMarks} marks   ·   ${percent}%   ·   ${mcqDuration(result.totalTimeMs)}`,
      margin + 16,
      y,
      19,
      true,
      "#9a4a1d",
    );
    y += 49;
  }
  flush();
  pdf.save(`student-report-${report.mobile}.pdf`);
}
