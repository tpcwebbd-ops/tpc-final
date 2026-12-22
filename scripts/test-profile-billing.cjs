/*
|-----------------------------------------
| Profile billing privacy regression tests
|-----------------------------------------
*/
const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");
function load(path, imports) {
  const module = { exports: {} };
  const code = ts.transpileModule(fs.readFileSync(path, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  new Function("require", "module", "exports", code)((name) => {
    if (!Object.hasOwn(imports, name)) throw new Error(`Unexpected dependency ${name}`);
    return imports[name];
  }, module, module.exports);
  return module.exports;
}
let session = null, allowed = false, limited = false, calls = 0;
const route = load("src/app/api/dashboard/profile/v1/billing/route.ts", {
  "@/app/api/lib/api-rate-limit": { rateLimitDistributed: async () => limited ? new Response(null, { status: 429 }) : null },
  "@/app/api/lib/auth": { auth: { api: { getSession: async () => session } } },
  "@/app/api/lib/dashboard-authorization": { authorizeDashboardRequest: async (actual, path, method) => { calls++; assert.equal(actual, session); assert.equal(path, "/api/dashboard/profile/v1"); assert.equal(method, "GET"); return { allowed, state: { message: "Denied" } }; } },
});
(async () => {
  let response = await route.GET(new Request("http://localhost/api/dashboard/profile/v1/billing?studentId=other&mobile=017"));
  assert.equal(response.status, 401); assert.equal(calls, 0); assert.equal(response.headers.get("cache-control"), "private, no-store");
  session = { user: { id: "account-one" } };
  response = await route.GET(new Request("http://localhost/api/dashboard/profile/v1/billing"));
  assert.equal(response.status, 403); assert.equal(calls, 1);
  allowed = true;
  for (const query of ["", "?studentId=other&mobile=017&batchId=other", "?studentId=account-one"]) {
    response = await route.GET(new Request(`http://localhost/api/dashboard/profile/v1/billing${query}`));
    assert.equal(response.status, 200); assert.equal(response.headers.get("cache-control"), "private, no-store");
    assert.deepEqual(await response.json(), { status: "unlinked" });
  }
  session = { user: { id: "account-two" } };
  response = await route.GET(new Request("http://localhost/api/dashboard/profile/v1/billing?studentId=account-one&mobile=017"));
  assert.deepEqual(await response.json(), { status: "unlinked" });
  limited = true;
  response = await route.GET(new Request("http://localhost/api/dashboard/profile/v1/billing"));
  assert.equal(response.status, 429);
  const page = fs.readFileSync("src/app/dashboard/profile/billing-and-report/page.tsx", "utf8");
  assert.doesNotMatch(page, /December 2026|November 2026|sample fees/);
  assert.match(page, /result\?\.userId !== userId/);
  console.log("PASS anonymous, unauthorized, rate-limited and unlinked profile billing privacy");
})().catch((error) => { console.error(error); process.exitCode = 1; });
