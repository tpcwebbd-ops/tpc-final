/*
|-----------------------------------------
| setting up seo-metadata.ts for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
| @copyright: Toufiquer, 22 October 2026
|-----------------------------------------
*/

import "server-only";

import type { Metadata, ResolvingMetadata } from "next";

import { pageCard, siteName, socialMetadata } from "@/lib/pages/social-metadata";
import { getSeoSettings } from "@/lib/services/seo-settings";

export async function getPublishedPageSeoMetadata(
  page: { id: string; title: string; description: string; path: string } | null,
  parent: ResolvingMetadata,
): Promise<Metadata> {
  // The homepage also exists without a published CMS record.
  const path = page?.path ?? "/";
  const card = pageCard(path);
  const [setting, inherited] = await Promise.all([
    page ? getSeoSettings({ type: "page", pageId: page.id }) : null,
    parent,
  ]);
  const home = path === "/";
  const title = setting?.title || (!home && page?.title) || inherited.title?.absolute || siteName;
  const description = setting?.description || (!home && page?.description) || inherited.description || siteName;
  const metadata = socialMetadata({
    title,
    description,
    path,
    card,
    canonicalUrl: setting?.canonicalUrl,
    socialImage: setting?.socialImage,
  });
  if (card === "default" && !setting?.socialImage && inherited.openGraph?.images) {
    return {
      ...metadata,
      openGraph: { ...metadata.openGraph, images: inherited.openGraph.images },
      twitter: { ...metadata.twitter, images: inherited.openGraph.images },
    };
  }
  return metadata;
}
