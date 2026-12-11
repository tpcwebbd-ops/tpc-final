import { readFile, writeFile } from "node:fs/promises";
import { createCanvas } from "@napi-rs/canvas";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

const task = getDocument({ data: new Uint8Array(await readFile("tmp/pdfs/practice-quiz-demo.pdf")), standardFontDataUrl: "node_modules/pdfjs-dist/standard_fonts/" });
const doc = await task.promise;
const page = await doc.getPage(1);
const viewport = page.getViewport({ scale: 1.5 });
const canvas = createCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
await page.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;
await writeFile("tmp/pdfs/practice-quiz-demo.png", canvas.toBuffer("image/png"));
await task.destroy();
