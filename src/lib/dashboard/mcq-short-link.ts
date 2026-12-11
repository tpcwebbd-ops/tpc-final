/*
|-----------------------------------------
| setting up compact public assessment links
|-----------------------------------------
*/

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

export function mcqSharePath(slug: string): string {
  const code = mcqShortCode(slug);
  return code ? `/q/${code}` : `/mcq/${encodeURIComponent(slug)}`;
}
