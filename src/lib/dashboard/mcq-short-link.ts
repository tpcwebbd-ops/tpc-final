/*
|-----------------------------------------
| setting up compact public assessment links
|-----------------------------------------
*/

import { MCQ_KINDS, MCQ_TYPES, type McqExamKind } from "@/lib/dashboard/mcq-exams";

export function parseMcqCode(code: string) {
  const match = /^([A-Z]{2})([1-9][0-9]{0,4})$/.exec(code);
  if (!match) return null;
  const kind = match[1] === "MQ" ? "monthly" : MCQ_KINDS.find((key) => MCQ_TYPES[key].prefix === match[1]);
  const number = Number(match[2]);
  return kind && number < 36 ** 3 ? { kind, number } : null;
}

/** Encode the existing 128-bit slug without changing the assessment's identity. */
export function mcqShortCode(slug: string): string | null {
  if (!/^[a-f0-9]{32}$/.test(slug)) return null;
  const bytes = slug
    .match(/../g)!
    .map((hex) => String.fromCharCode(parseInt(hex, 16)))
    .join("");
  return btoa(bytes).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

export function mcqSlugFromShortCode(code: string): string | null {
  if (!/^[A-Za-z0-9_-]{22}$/.test(code)) return null;
  try {
    const bytes = atob(`${code.replaceAll("-", "+").replaceAll("_", "/")}==`);
    const slug = Array.from(bytes, (byte) => byte.charCodeAt(0).toString(16).padStart(2, "0")).join("");
    return mcqShortCode(slug) === code ? slug : null;
  } catch {
    return null;
  }
}

/** The first three characters identify a batch; 000 means no specific batch. */
export function mcqSharePath(
  slug: string,
  quizCode?: string,
  batchCode = "000",
  shareAlias?: string,
  kind?: McqExamKind,
): string {
  if (/^[0-9A-Z]{3}$/.test(quizCode ?? "")) {
    const type = kind ?? MCQ_KINDS.find((key) => shareAlias?.startsWith(MCQ_TYPES[key].prefix.toLowerCase() + "-"));
    const quiz = `${MCQ_TYPES[type ?? "practice"].prefix}${parseInt(quizCode!, 36)}`;
    if (batchCode !== "000" && /^[0-9A-Z]{3}$/.test(batchCode))
      return `/q/B${parseInt(batchCode, 36)}/${quiz}`;
    return `/p/${quiz}`;
  }
  // An optimistic assignment may appear before its batch number has loaded.
  if (batchCode !== "000" && /^[0-9A-Z]{3}$/.test(batchCode))
    return `/mcq/${encodeURIComponent(slug)}?batch=${batchCode}`;
  if (/^(?:pq|wq)-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(shareAlias ?? "")) return `/q/${shareAlias}`;
  if (/^mt-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(shareAlias ?? "")) return `/m/${shareAlias}`;
  const code = mcqShortCode(slug);
  return code ? `/q/${code}` : `/mcq/${encodeURIComponent(slug)}`;
}
