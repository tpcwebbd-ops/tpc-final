/* setting up server-rendered Open Graph and Twitter cards */
import "server-only";

import type { Metadata } from "next";

import { getCanonicalAppUrl } from "@/app/api/lib/canonical-app-url";

export const siteName = "Test Preparation Center";

// Change the filename here when publishing a new image version.
const cards = {
  default: ["default.png", "TestPrep Center"],
  home: ["homepage.png", "Test Preparation Center — Excel with TestPrep!"],
  practice: ["practice-quiz.png", "TestPrep Practice Quiz"],
  monthly: ["monthly-test.png", "TestPrep Monthly Test"],
  workbook: ["word-book.png", "TestPrep Word Book"],
  final: ["final-exam.png", "TestPrep Final Exam"],
  materials: ["class-materials.png", "TestPrep Class Materials"],
  kids: ["kids-spoken.png", "TestPrep Kids Spoken English"],
  care: ["kids-intensive-care.png", "TestPrep Kids Intensive Care"],
  math: ["kids-math.png", "TestPrep Kids Math"],
  spoken: ["spoken-english.png", "TestPrep Spoken English"],
  ielts: ["ielts.png", "TestPrep IELTS Preparation"],
  results: ["quiz-result.png", "TestPrep Quiz Results"],
  batch1: ["tpc-kids-batch-1.jpg", "TPC English Intensive Care for Kids — Batch 1"],
  batch2: ["tpc-kids-batch-2.jpg", "TPC English Intensive Care for Kids — Batch 2"],
} as const;

export type SocialCard = keyof typeof cards;

const pageCards = new Map<string, SocialCard>([
  ["kids-spoken-english", "kids"],
  ["kids-intensive-care", "care"],
  ["english-intensive-care", "care"],
  ["kids-math", "math"],
  ["kids-mathematics", "math"],
  ["spoken-english", "spoken"],
  ["ielts", "ielts"],
  ["ielts-preparation", "ielts"],
  ["class-materials", "materials"],
  ["practice-quiz", "practice"],
  ["monthly-test", "monthly"],
  ["word-book", "workbook"],
  ["final-exam", "final"],
  ["quiz-result", "results"],
]);

export function pageCard(path: string): SocialCard {
  if (path === "/") return "home";
  for (const segment of path.split("/").reverse()) {
    const match = pageCards.get(segment);
    if (match) return match;
  }
  return "default";
}

// Settings copied between environments can still point at a development origin.
export function canonicalPageUrl(path: string, configured?: string | null) {
  const base = getCanonicalAppUrl();
  if (configured && URL.canParse(configured)) {
    const url = new URL(configured);
    if (url.origin === base.origin && !url.username && !url.password && !url.search && !url.hash) return url.href;
  }
  const url = new URL(path, base);
  return url.origin === base.origin ? url.href : base.href;
}

type SocialPage = {
  title: string;
  description: string;
  path?: string;
  canonicalUrl?: string | null;
  card?: SocialCard;
  socialImage?: string | null;
};

export function socialMetadata({
  title,
  description,
  path,
  canonicalUrl,
  card = "default",
  socialImage,
}: SocialPage): Metadata {
  const base = getCanonicalAppUrl();
  const canonical = path ? canonicalPageUrl(path, canonicalUrl) : undefined;
  const [file, alt] = cards[card];
  const custom = socialImage && URL.canParse(socialImage, base) ? new URL(socialImage, base) : null;
  // Legacy SEO records use the app icon as a placeholder. Keep social artwork independent.
  const image =
    custom &&
    (custom.protocol === "https:" || custom.origin === base.origin) &&
    !custom.username &&
    !custom.password &&
    !/^\/(logo\.png|favicon\.ico)$/i.test(custom.pathname)
      ? { url: custom.href, alt: title }
      : { url: new URL(`/og-images/${file}`, base).href, width: 1200, height: 630, alt };

  return {
    title,
    description,
    ...(canonical ? { alternates: { canonical } } : {}),
    openGraph: { type: "website", siteName, title, description, url: canonical, images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}
