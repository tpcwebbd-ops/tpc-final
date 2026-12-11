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
import { mcqSlugFromSixCharacterCode } from "@/lib/services/mcq-exams";

export async function GET(request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  let slug = mcqSlugFromShortCode(code);
  if (/^[0-9A-Z]{6}$/.test(code)) {
    const limited = await rateLimitDistributed(request, "mcq-short-link", 60, 60_000);
    if (limited) return limited;
    slug = await mcqSlugFromSixCharacterCode(code);
  }
  if (!slug) return new Response("Assessment link not found.", { status: 404 });
  return Response.redirect(new URL(`/mcq/${slug}`, request.url), 307);
}
