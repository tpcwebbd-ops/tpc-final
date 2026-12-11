/*
|-----------------------------------------
| setting up readable monthly test links for the public exam
|-----------------------------------------
*/

import { rateLimitDistributed } from "@/app/api/lib/api-rate-limit";
import { mcqSlugFromShareAlias } from "@/lib/services/mcq-exams";

export async function GET(request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (!code.startsWith("mt-")) return new Response("Assessment link not found.", { status: 404 });
  const limited = await rateLimitDistributed(request, "mcq-short-link", 60, 60_000);
  if (limited) return limited;
  const slug = await mcqSlugFromShareAlias(code);
  if (!slug) return new Response("Assessment link not found.", { status: 404 });
  return Response.redirect(new URL(`/mcq/${slug}`, request.url), 307);
}
