# Test Preparation Center sharing previews

The Next.js 16 App Router renders the preview in the server response. The site name is **Test Preparation Center** and the brand tagline is **Excel with TestPrep!**. The browser icon, PWA icons and UI still use their original files.

## How a link selects its card

| Public URL | Source of text | File under `public/og-images/` |
| --- | --- | --- |
| `/` | Homepage SEO, then layout SEO | `homepage.png` |
| `/kids-spoken-english` | Published page or its SEO override | `kids-spoken.png` |
| `/ielts-preparation` | Published page or its SEO override | `ielts.png` |
| Other published CMS paths | Page SEO, then public page fields, then layout defaults | Most specific matching category, then layout image or `default.png` |
| `/q/B1/PQ4`, `/q/B1/MT1` | Batch 1 and the assigned assessment | `tpc-kids-batch-1.jpg` |
| `/q/B2/PQ1` | Batch 2 and the assigned assessment | `tpc-kids-batch-2.jpg` |
| Other assigned `/q/B{n}/PQ{m}` and `/q/B{n}/MT{m}` links | Batch number, assessment number, kind and public title | `practice-quiz.png` or `monthly-test.png` |
| `/p/PQ{n}`, `/p/MT{n}` | Standalone code and saved assessment kind | `practice-quiz.png` or `monthly-test.png` |
| `/mcq/{slug}` with optional `?batch=001` | Assessment and validated batch membership | Batch card first, then assessment card |
| `/result/student` | Fixed public lookup instructions | `quiz-result.png` |

Examples require an existing assignment. Batch 1 and 2 artwork takes priority over the general quiz and monthly test cards. The two batch numbers refer to the URL, independent of database IDs and titles. Short links at `/q/{code}` and `/m/{code}` still redirect to the MCQ page. The destination supplies the metadata.

The registry also includes `kids-intensive-care.png`, `kids-math.png`, `spoken-english.png`, `class-materials.png` and `final-exam.png` for matching CMS path segments. A registry entry does not publish a page. The homepage course panels have no separate route unless a corresponding CMS page is published. Account, search, dashboard and private course screens remain outside public sharing. No exam or material has been made public.

## Update titles, descriptions and URLs

- Edit a published page's SEO fields in **Dashboard → Admin → SEO**. Page-level titles and descriptions take precedence. Edit the homepage SEO record to change its current `TPC` title and `Testprep Center` description. The public course pages use their own names and descriptions when they have no overrides.
- `src/lib/pages/social-metadata.ts` builds the Open Graph, Twitter and canonical fields. `src/lib/pages/seo-metadata.ts` applies CMS settings. A valid same-origin page canonical overrides the path. Stale localhost settings are ignored on the production origin. A layout canonical cannot replace every page URL. The sitemap uses the same canonical resolver.
- `src/lib/pages/mcq-metadata.ts` controls labels, description wording and batch artwork. For example, `/q/B1/PQ4` produces **Practice Quiz 4** and includes **Batch 1** with the public MCQ title. Batch numbering can differ from standalone numbering for the same exam. Edit the assessment title in the MCQ dashboard to update the subject in the description. Use only public text in that field.
- `src/lib/services/mcq-exams.ts` selects share fields without loading an attempt or using a student session. Draft titles are suppressed. The server validates the batch and discards unrelated query parameters. Keep the noindex rules on quizzes and results. Never add student identifiers, questions, answers, scores or access tokens to preview fields.

## Replace artwork or add a category

1. Save a 1200 × 630 PNG or JPEG in `public/og-images/`. Keep the main subject in the middle square and aim for under 300 KB. Use a new filename for each revision, such as `practice-quiz-v2.png`.
2. Update the filename and alt text in `cards` in `src/lib/pages/social-metadata.ts`. Keep older files available while cached links still use them. For an individual CMS page, its social image setting can point to a public site path or an HTTPS image. Built-in cards include dimensions. External or custom overrides have no assumed dimensions. The legacy `/Logo.png` and favicon placeholders fall back to the configured card.
3. For a new course, map its lowercase path segment in `pageCards` or set the image for just that page in the dashboard. The deepest matching segment wins, so a nested `class-materials` page can override its parent course.
4. For an additional batch, add its card and register the decimal batch number in `batchCards` in `src/lib/pages/mcq-metadata.ts`. Unmapped batches keep their normal assessment card.
5. For a new public quiz or exam kind, extend the MCQ kind, validation, share-link generation and route parser together. Add its label and matching card key, then test valid and unassigned links. For a standalone public CMS exam page, a `pageCards` entry is sufficient. Monthly tests and final exams have distinct artwork.

The checked-in images are static. No rendering step is required during deployment. To rebuild the original branded set, run `node scripts/render-og-images.mjs` from the project root with dependencies installed. It uses the existing Sharp installation, `public/Logo.png` and both original `public/batch/tpc-kids-batch-{1,2}.jpg` files. It overwrites the original output filenames, so preserve custom replacements under versioned names. Replacing a UI logo or a source JPG alone does not change the deployed cards.

## Verify before deployment

Set `BETTER_AUTH_URL=https://www.tpc-eng.com` for **both build and runtime**. This is the site's existing origin setting. A local HTTP override can otherwise be baked into static HTML. Use the usual database and application environment for the build. From PowerShell in the project root, run these commands in a temporary shell.

```powershell
$env:BETTER_AUTH_URL = 'https://www.tpc-eng.com'
npx tsc --noEmit
npm run lint
npm run test:mcq-exams
npm run build
node scripts/test-open-graph.mjs
```

The MCQ tests use isolated data. The HTML smoke test starts the production build on a temporary loopback port and requests the listed public routes using the configured database. It expects the sample quizzes and courses to exist. Update its fixtures when assignments or filenames change. It checks image responses, MIME types, sizes, canonical URLs, duplicate tags, robots rules, sitemap, icons and crawler-visible metadata. No WhatsApp messages are sent.

For invalid batch links, check the rendered not-found page and the `noindex` tag. Next.js can send HTTP 200 if the loading shell has already started streaming. No assessment preview should be present. Older redirect routes use the existing production rate limiter. A 503 about client identity indicates that the trusted proxy IP header is missing. Verify the existing hosting configuration for those routes without relaxing the rate limiter.

## Verify after deployment and troubleshoot cached cards

Deploy the application and `public/og-images/` together. Confirm that the production host serves the new files without login, a challenge page or a redirect to a private route.

```powershell
$site = 'https://www.tpc-eng.com'
curl.exe -sS -A 'WhatsApp/2.24' "$site/q/B1/PQ4" | ForEach-Object { ($_ -split '</head>')[0] -split '><' } | Select-String 'og:|twitter:|canonical'
curl.exe -sS -A 'TelegramBot' "$site/q/B2/PQ1" | ForEach-Object { ($_ -split '</head>')[0] -split '><' } | Select-String 'og:|twitter:|canonical'
Get-ChildItem public/og-images -File | ForEach-Object { curl.exe -sS -o NUL -w "%{http_code} %{content_type} %{url_effective}\n" "$site/og-images/$($_.Name)" }
```

Expect a single set of tags inside the initial head, an absolute HTTPS canonical matching `og:url`, and HTTP 200 with `image/png` or `image/jpeg` for each card. Confirm the homepage, both courses, and a result lookup URL separately. The proxy protects dashboard routes. Public cards and quiz URLs must also remain accessible through the hosting provider and CDN. `next.config.ts` extends Next's HTML-limited bot list for Telegram and Meta. Recheck the imported bot list and rerun the smoke test after Next upgrades.

Paste a fresh link into a WhatsApp draft and wait for the preview. If an old preview appears, first check the deployed HTML and the exact image URL. Test a temporary link such as `https://www.tpc-eng.com/q/B1/PQ4?preview=2`. The page keeps the clean canonical URL. A new query may prompt a new fetch, but platforms can reuse a cached canonical. Publish a versioned image URL for changed artwork. Facebook's Sharing Debugger can request another Facebook scrape. The site cannot forcibly clear WhatsApp's remote cache or rewrite previews in existing messages.
