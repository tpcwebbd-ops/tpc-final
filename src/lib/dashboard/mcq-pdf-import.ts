/*
|-----------------------------------------
| setting up practice quiz questions imported from PDF text
|-----------------------------------------
*/
import { DEFAULT_MCQ_MARKS, MAX_MCQ_QUESTIONS, type McqQuestion } from "./mcq-exams";

export function pdfItemsToText(items: ({ str: string; transform: number[]; hasEOL: boolean } | object)[]) {
  let text = "";
  let lastY: number | undefined;
  for (const item of items) {
    if (!("str" in item) || !("transform" in item) || !("hasEOL" in item)) continue;
    const textItem = item as { str: string; transform: number[]; hasEOL: boolean };
    const y = textItem.transform[5];
    if (lastY !== undefined && Math.abs(y - lastY) > 2 && !text.endsWith("\n")) text += "\n";
    text += textItem.str;
    if (textItem.hasEOL) text += "\n";
    lastY = y;
  }
  return text;
}

const optionIndex = (value: string) =>
  "ABCD".indexOf(value.toUpperCase()) >= 0 ? "ABCD".indexOf(value.toUpperCase()) : "কখগঘ".indexOf(value);

/** Parse the numbered, text-based question format shown in the downloadable template. */
export function parseMcqPdfText(text: string): McqQuestion[] {
  const lines = text
    .replace(/\r/g, "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  const questions: McqQuestion[] = [];
  let current: { number: string; question: string; options: string[]; answer: number; field: number } | null = null;

  function finish() {
    if (!current) return;
    if (
      !current.question.trim() ||
      current.options.length !== 4 ||
      current.options.some((option) => !option.trim()) ||
      current.answer < 0
    ) {
      throw new Error(
        `Question ${current.number} is incomplete. Include four options and an answer, as in the demo PDF.`,
      );
    }
    if (current.question.length > 4000 || current.options.some((option) => option.length > 1000)) {
      throw new Error(`Question ${current.number} or an option is too long.`);
    }
    questions.push({
      id: crypto.randomUUID(),
      question: current.question.trim(),
      options: current.options.map((option) => option.trim()),
      correctOptionIndex: current.answer,
      marks: DEFAULT_MCQ_MARKS,
    });
    if (questions.length > MAX_MCQ_QUESTIONS)
      throw new Error(`A quiz can contain at most ${MAX_MCQ_QUESTIONS} questions.`);
  }

  for (const line of lines) {
    const question = line.match(/^(?:question\s*)?([0-9০-৯]+)[.)]\s+(.+)$/i);
    const option = line.match(/^([A-Da-dকখগঘ])[.)]\s+(.+)$/u);
    const answer = line.match(/^(?:answer|correct answer|উত্তর|সঠিক উত্তর)\s*[:：]\s*([A-Da-dকখগঘ])(?:[.)\s]|$)/iu);
    if (question) {
      finish();
      current = { number: question[1], question: question[2], options: [], answer: -1, field: -1 };
    } else if (current && option) {
      const index = optionIndex(option[1]);
      if (index !== current.options.length)
        throw new Error(`Question ${current.number} must have options A to D in order.`);
      current.options.push(option[2]);
      current.field = index;
    } else if (current && answer) {
      if (current.answer !== -1) throw new Error(`Question ${current.number} has more than one answer.`);
      current.answer = optionIndex(answer[1]);
      current.field = -2;
    } else if (current && current.field === -1) {
      current.question += ` ${line}`;
    } else if (current && current.field >= 0) {
      current.options[current.field] += ` ${line}`;
    } else if (current) {
      throw new Error(`Unexpected text after the answer to question ${current.number}. Follow the demo PDF format.`);
    }
  }
  finish();
  if (!questions.length)
    throw new Error(
      "No questions found. Use a text-based PDF formatted like the demo; scanned images cannot be imported.",
    );
  return questions;
}
