// Run manually from the project root. These static cards are independent of runtime icons.
import { mkdir, readFile } from "node:fs/promises";

import sharp from "sharp";

const output = "public/og-images";
await mkdir(output, { recursive: true });
const logo = await readFile("public/Logo.png");
const cards = [
  ["homepage", "Excel with TestPrep!", "#e01623"],
  ["default", "Test Preparation Center", "#174bbb"],
  ["practice-quiz", "Practice Quiz", "#1165d9"],
  ["monthly-test", "Monthly Test", "#782bbc"],
  ["word-book", "Word Book", "#0b8177"],
  ["final-exam", "Final Exam", "#dd2332"],
  ["class-materials", "Class Materials", "#047978"],
  ["kids-spoken", "Kids Spoken English", "#125ccc"],
  ["kids-intensive-care", "Kids Intensive Care", "#803fc3"],
  ["kids-math", "Kids Math", "#087b67"],
  ["spoken-english", "Spoken English", "#1656ad"],
  ["ielts", "IELTS Preparation", "#ca183a"],
  ["quiz-result", "Quiz Results", "#1d6c5c"],
];

// Keep the artwork within the central square for clients using compact thumbnails.
function frame(accent, content) {
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
    <defs>
      <pattern id="dots" width="26" height="26" patternUnits="userSpaceOnUse">
        <circle cx="6" cy="6" r="3" fill="${accent}"/>
      </pattern>
      <path id="star" d="M0 -34 Q4 -4 31 0 Q4 4 0 34 Q-4 4 -31 0 Q-4 -4 0 -34"/>
      <g id="edge">
        <circle cx="-76" cy="23" r="260" fill="${accent}" />
        <circle cx="-76" cy="23" r="207" fill="none" stroke="white" stroke-width="3" opacity=".4"/>
        <circle cx="110" cy="126" r="54" fill="#ffcd40"/>
        <path d="M-80 384 Q90 398 143 540 T344 723 H-80" fill="${accent}" opacity=".12"/>
        <path d="M-34 449 Q58 450 104 594 T240 713" fill="none" stroke="${accent}" stroke-width="9"/>
        <rect x="28" y="311" width="140" height="101" fill="url(#dots)" opacity=".42"/>
        <use href="#star" x="230" y="223" fill="#ffbf24"/>
        <use href="#star" x="243" y="475" fill="${accent}" />
      </g>
    </defs>
    <rect width="1200" height="630" fill="#fffefe"/>
    <use href="#edge"/><use href="#edge" transform="rotate(180 600 315)"/>
    ${content}
  </svg>`);
}

for (const [name, label, accent] of cards) {
  const home = name === "homepage";
  const size = home ? 590 : 390;
  const content = `
    <image href="data:image/png;base64,${logo.toString("base64")}" x="${600 - size / 2}" y="${home ? -66 : -27}" width="${size}" height="${size}"/>
    <g text-anchor="middle" font-family="Arial, sans-serif">
      <text x="600" y="${home ? 477 : 385}" font-size="${home ? 49 : Math.min(84, 1040 / label.length)}" font-weight="bold" fill="#111f3b">${label}</text>
      ${home ? "" : '<text x="600" y="457" font-size="32" font-weight="bold" fill="' + accent + '">Excel with TestPrep!</text>'}
      <path d="M552 523h96" stroke="${accent}" stroke-width="9" stroke-linecap="round"/>
    </g>`;
  await sharp(frame(accent, content)).png({ palette: true }).toFile(`${output}/${name}.png`);
}

for (const [batch, accent] of [
  [1, "#105bd1"],
  [2, "#8d16ba"],
]) {
  const name = `tpc-kids-batch-${batch}.jpg`;
  const artwork = await readFile(`public/batch/${name}`);
  const content = `<clipPath id="badge"><circle cx="600" cy="315" r="289"/></clipPath>
    <image href="data:image/jpeg;base64,${artwork.toString("base64")}" x="310" y="25" width="580" height="580" clip-path="url(#badge)"/>`;
  await sharp(frame(accent, content)).jpeg({ quality: 93 }).toFile(`${output}/${name}`);
}
