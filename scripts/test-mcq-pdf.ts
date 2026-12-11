/* Practice quiz PDF template and import regression checks. */
import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

import { createMcqDemoPdf, MCQ_PDF_REQUIREMENTS } from "../src/lib/dashboard/mcq-pdf-demo";
import { parseMcqPdfText, pdfItemsToText } from "../src/lib/dashboard/mcq-pdf-import";

const demo = await createMcqDemoPdf();
const bytes = new Uint8Array(demo.output("arraybuffer"));
if (process.env.MCQ_PDF_SAMPLE) await writeFile(process.env.MCQ_PDF_SAMPLE, bytes);
const task = getDocument({ data: bytes });
const pdf = await task.promise;
const page = await pdf.getPage(1);
const parsed = parseMcqPdfText(pdfItemsToText((await page.getTextContent()).items));
assert.equal(parsed.length, 5);
assert.deepEqual(
  parsed.map((question) => question.correctOptionIndex),
  [1, 2, 0, 3, 2],
);
assert.ok(parsed.every((question) => question.options.length === 4));
assert.equal(parsed[2].options[0], "Dhaka");
await task.destroy();

const promptExample = MCQ_PDF_REQUIREMENTS.split("1. What is 2 + 2?")[1].split("\n\nRequirements:")[0];
const promptQuestions = parseMcqPdfText(`1. What is 2 + 2?${promptExample}`);
assert.deepEqual(
  promptQuestions.map((question) => question.correctOptionIndex),
  [1, 2],
);
assert.ok(promptQuestions.every((question) => question.options.length === 4));

const bengali = parseMcqPdfText("১. প্রশ্ন কী?\nক. এক\nখ. দুই\nগ. তিন\nঘ. চার\nউত্তর: খ");
assert.equal(bengali[0].correctOptionIndex, 1);
assert.throws(() => parseMcqPdfText("1. Missing answer\nA. a\nB. b\nC. c\nD. d"), /incomplete/);
assert.throws(() => parseMcqPdfText("1. Missing option\nA. a\nB. b\nD. d\nAnswer: A"), /options A to D/);
assert.throws(() => parseMcqPdfText("A scanned page without readable text"), /No questions/);
const tooMany = Array.from(
  { length: 201 },
  (_, index) => `${index + 1}. Question\nA. a\nB. b\nC. c\nD. d\nAnswer: A`,
).join("\n");
assert.throws(() => parseMcqPdfText(tooMany), /at most 200/);
console.log("Practice quiz PDF import checks passed.");
