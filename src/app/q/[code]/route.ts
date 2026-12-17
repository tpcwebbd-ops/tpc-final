/*
|-----------------------------------------
| setting up route.ts for the App
| @author: Toufiquer Rahman<toufiquer.0@gmail.com>
| @copyright: Toufiquer, 11 December, 2026
|-----------------------------------------
*/

/*
|-----------------------------------------
| redirect compact assessment links to the public exam
|-----------------------------------------
*/

import { rateLimitDistributed } from "@/app/api/lib/api-rate-limit";
import { mcqSlugFromShortCode } from "@/lib/dashboard/mcq-short-link";
import { mcqSlugFromShareAlias, mcqSlugFromSixCharacterCode } from "@/lib/services/mcq-exams";

export async function GET(request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  let slug = mcqSlugFromShortCode(code);
  if (/^[0-9A-Z]{6}$/.test(code) || /^(?:pq|wq)-/.test(code)) {
    const limited = await rateLimitDistributed(request, "mcq-short-link", 60, 60_000);
    if (limited) return limited;
    slug = /^(?:pq|wq)-/.test(code) ? await mcqSlugFromShareAlias(code) : await mcqSlugFromSixCharacterCode(code);
  }
  if (!slug) return new Response("Assessment link not found.", { status: 404 });
  const destination = new URL(`/mcq/${slug}`, request.url);
  if (/^[0-9A-Z]{6}$/.test(code) && !code.startsWith("000")) destination.searchParams.set("batch", code.slice(0, 3));
  return Response.redirect(destination, 307);
}
