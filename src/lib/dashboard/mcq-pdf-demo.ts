/*
|-----------------------------------------
| setting up the practice quiz PDF template
|-----------------------------------------
*/
export const MCQ_PDF_REQUIREMENTS = `Convert the uploaded PDF into one or more downloadable, text-based PDFs that can be imported into my MCQ system.

Extract all multiple-choice questions, their four options, and their correct answers from the source. Preserve their original language, wording, order, and meaning. Use OCR if the source is scanned, but make sure the output PDF contains selectable, searchable text, not images of text. Embed suitable fonts so Bengali and other characters remain readable and extract correctly.

Format every question exactly like this example, with each question, option, and answer on its own line:

1. What is 2 + 2?
A. 3
B. 4
C. 5
D. 6
Answer: B

2. Which planet is known as the Red Planet?
A. Earth
B. Venus
C. Mars
D. Jupiter
Answer: C

Requirements:
- Number questions consecutively using 1., 2., 3., and so on. Put the question text after the number.
- Provide exactly four non-empty options, labeled A. through D. in that order, followed immediately by one Answer: line containing only the correct option letter (A, B, C, or D).
- If the source has an answer key, match each answer to its question. If an answer, option, or question is missing, unclear, or cannot be verified, ask me for clarification instead of guessing or inventing content.
- Use a single-column layout in normal reading order. Do not include headers, footers, page numbers, explanations, answer keys, tables, or other text between questions. Do not split a question across pages.
- Keep each PDF at or below 200 questions, 100 pages, and 10 MB. If needed, split the output into multiple PDFs and preserve every question in order.
- Return the finished PDF file or files for download, not just instructions or a preview.`;

export async function createMcqDemoPdf(title = "Practice Quiz") {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ unit: "mm", format: "a4" });
  const questions = [
    ["What is 2 + 2?", "3", "4", "5", "6", "B"],
    ["Which planet is known as the Red Planet?", "Earth", "Venus", "Mars", "Jupiter", "C"],
    ["What is the capital of Bangladesh?", "Dhaka", "Chattogram", "Khulna", "Sylhet", "A"],
    ["Which animal is a mammal?", "Shark", "Frog", "Eagle", "Dolphin", "D"],
    ["How many days are there in a week?", "Five", "Six", "Seven", "Eight", "C"],
  ];
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(17);
  pdf.text(`${title} - PDF Template`, 18, 19);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(10);
  pdf.text("Use this format for each question. Write each option and answer on its own line.", 18, 27);
  let y = 37;
  questions.forEach(([question, a, b, c, d, answer], index) => {
    pdf.setFont("helvetica", "bold");
    pdf.text(`${index + 1}. ${question}`, 18, y);
    pdf.setFont("helvetica", "normal");
    [a, b, c, d].forEach((option, optionIndex) =>
      pdf.text(`${"ABCD"[optionIndex]}. ${option}`, 23, y + 5 * (optionIndex + 1)),
    );
    pdf.text(`Answer: ${answer}`, 23, y + 25);
    y += 43;
  });
  return pdf;
}
