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

import { mcqSlugFromShortCode } from "@/lib/dashboard/mcq-short-link";

export async function GET(request: Request, { params }: { params: Promise<{ code: string }> }) {
  const slug = mcqSlugFromShortCode((await params).code);
  if (!slug) return new Response("Assessment link not found.", { status: 404 });
  return Response.redirect(new URL(`/mcq/${slug}`, request.url), 307);
}
