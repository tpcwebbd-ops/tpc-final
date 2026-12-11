/*
|-----------------------------------------
| setting up the practice quiz PDF template
|-----------------------------------------
*/
export async function createMcqDemoPdf() {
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
  pdf.text("Practice Quiz - PDF Template", 18, 19);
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
