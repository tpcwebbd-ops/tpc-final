// Smoke-test the production build over loopback. Run with the same environment as the build.
import assert from "node:assert/strict";
import { once } from "node:events";
import { readdir } from "node:fs/promises";
import { createServer } from "node:http";

import next from "next";
import sharp from "sharp";

process.env.NODE_ENV = "production";
const origin = "https://www.tpc-eng.com";
const app = next({ dev: false, hostname: "127.0.0.1" });
const server = createServer(app.getRequestHandler());

async function check() {
  await app.prepare();
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const local = `http://127.0.0.1:${server.address().port}`;
  const files = await readdir("public/og-images");
  for (const file of files) {
    const res = await fetch(`${local}/og-images/${file}`, { redirect: "error" });
    assert.equal(res.status, 200, file);
    const data = Buffer.from(await res.arrayBuffer());
    const { width, height, format } = await sharp(data).metadata();
    assert.deepEqual([width, height], [1200, 630], file);
    assert.equal(res.headers.get("content-type"), `image/${format}`, file);
    assert.ok(data.length < 300 * 1024, file);
  }
  console.log("Verified", files.length, "public preview images");
  const robots = await (await fetch(local + "/robots.txt")).text();
  assert.doesNotMatch(robots, /^Disallow: \/(?:og-images|q|p|mcq|result)(?:\/|$)/m);
  assert.match(robots, /^Disallow: \/dashboard/m);
  const sitemap = await (await fetch(local + "/sitemap.xml")).text();
  assert.doesNotMatch(sitemap, /localhost/);
  assert.ok(sitemap.includes(`<loc>${origin}/</loc>`));

  const pages = [
    ["/", "homepage.png"],
    ["/kids-spoken-english", "kids-spoken.png"],
    ["/ielts-preparation", "ielts.png"],
    ["/about-us", "default.png"],
    ["/result/student", "quiz-result.png"],
    ["/p/PQ1", "practice-quiz.png"],
    ...[1, 4, 7, 8].map((n) => [`/q/B1/PQ${n}`, "tpc-kids-batch-1.jpg"]),
    ["/q/B2/PQ1", "tpc-kids-batch-2.jpg"],
  ];
  for (const [path, file] of pages) {
    const bots = ["WhatsApp/2.24"];
    if (path === "/q/B1/PQ4") bots.push("facebookexternalhit/1.1", "TelegramBot", "Twitterbot", "meta-externalagent");
    for (const bot of bots) {
      const res = await fetch(local + path + "?preview=test&token=private-marker", {
        headers: { "User-Agent": bot },
        redirect: "error",
      });
      assert.equal(res.status, 200, path);
      const html = await res.text();
      const head = html.split("</head>")[0];
      const tags = {};
      for (const [tag, key, value] of html.matchAll(
        /<meta (?:property|name)="((?:og|twitter):[^"]+)" content="([^"]+)"\s*\/>/g,
      )) {
        assert.ok(head.includes(tag), `${path} ${bot} streamed ${key}`);
        assert.ok(!tags[key], `${path} duplicate ${key}`);
        tags[key] = value;
      }
      const url = new URL(path, origin);
      const canonical = [...head.matchAll(/<link rel="canonical" href="([^"]+)"/g)].map((m) => m[1]);
      assert.equal(canonical.length, 1);
      assert.equal(new URL(canonical[0]).href, url.href);
      assert.equal(tags["og:url"], canonical[0]);
      assert.equal(tags["og:site_name"], "Test Preparation Center");
      assert.equal(tags["og:type"], "website");
      assert.equal(tags["og:image"], `${origin}/og-images/${file}`);
      assert.ok(files.includes(file));
      assert.equal(tags["og:image:width"], "1200");
      assert.equal(tags["og:image:height"], "630");
      assert.equal(tags["twitter:card"], "summary_large_image");
      for (const key of ["title", "description", "image", "image:alt"]) {
        assert.ok(tags[`og:${key}`], `${path} missing ${key}`);
        assert.equal(tags[`twitter:${key}`], tags[`og:${key}`]);
      }
      assert.doesNotMatch(JSON.stringify(tags), /private-marker|correctOptionIndex|studentName|tokenHash|localhost/i);
      assert.match(head, /rel="icon" href="\/Logo.png"/);
      assert.match(head, /rel="icon" href="\/favicon.ico/);
      const quiz = path.match(/^\/(?:q\/B\d+|p)\/(PQ|MT|WQ)\d+$/);
      if (quiz) {
        const expected = { PQ: "Practice Quiz", MT: "Monthly Test", WQ: "Word Book" }[quiz[1]];
        assert.equal(tags["og:title"], expected);
        assert.equal(tags["twitter:title"], expected);
        assert.ok(head.includes(`<title>${expected}</title>`));
      }
      if (path.startsWith("/q/")) {
        assert.ok(tags["og:description"].includes(`Batch ${path.split("/")[2].slice(1)}`));
      }
      if (/^\/(q|result|p)\//.test(path)) assert.match(head, /name="robots" content="noindex, nofollow"/);
      console.log("PASS", path, bot, tags["og:title"], tags["og:description"]);
    }
  }
}

try {
  await check();
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  server.close();
  await app.close();
}
// Database pools in the compiled app can outlive the temporary HTTP server.
process.exit(process.exitCode ?? 0);
