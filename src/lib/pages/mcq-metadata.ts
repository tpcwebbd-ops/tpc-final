/* setting up public assessment previews */
import "server-only";

import type { Metadata } from "next";

import { MCQ_TYPES, type McqExamKind } from "@/lib/dashboard/mcq-exams";
import { siteName, socialMetadata, type SocialCard } from "@/lib/pages/social-metadata";

const batchCards = new Map<number, SocialCard>([
  [1, "batch1"],
  [2, "batch2"],
]);
const robots = { index: false, follow: false };

type Assessment = { kind: McqExamKind; title?: string; number?: number };

export function mcqMetadata(path: string, assessment: Assessment | null, batchCode?: string): Metadata {
  if (!assessment) return { ...socialMetadata({ title: "Online Assessment", description: siteName }), robots };

  const { kind, number } = assessment;
  const batch = batchCode ? parseInt(batchCode, 36) : undefined;
  const subject = assessment.title?.trim();
  const title = number ? `${MCQ_TYPES[kind].title} ${number}` : subject || MCQ_TYPES[kind].title;
  const context = [batch && `Batch ${batch}`, subject !== title && subject].filter(Boolean).join(" · ");
  const description = [`Complete your ${title} online with ${siteName}.`, context].filter(Boolean).join(" ");
  const card = (batch && batchCards.get(batch)) || kind;

  return { ...socialMetadata({ title, description, path, card }), robots };
}
