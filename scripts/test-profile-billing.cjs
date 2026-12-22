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
let session = null, allowed = false, limited = false, calls = 0, billingFor = async () => ({ status: "unlinked" });
const route = load("src/app/api/dashboard/profile/v1/billing/route.ts", {
  "@/app/api/lib/api-rate-limit": { rateLimitDistributed: async () => limited ? new Response(null, { status: 429 }) : null },
  "@/app/api/lib/auth": { auth: { api: { getSession: async () => session } } },
  "@/lib/services/profile-billing": { getProfileBilling: (id) => billingFor(id) },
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
  billingFor = async (id) => ({ status: "linked", items: [{ id }] });
  response = await route.GET(new Request("http://localhost/api/dashboard/profile/v1/billing?studentId=account-one&batchId=other"));
  assert.deepEqual(await response.json(), { status: "linked", items: [{ id: "account-two" }] });
  limited = true;
  response = await route.GET(new Request("http://localhost/api/dashboard/profile/v1/billing"));
  assert.equal(response.status, 429);
  const page = fs.readFileSync("src/app/dashboard/profile/billing-and-report/page.tsx", "utf8");
  assert.doesNotMatch(page, /December 2026|November 2026|sample fees/);
  assert.match(page, /result\?\.userId !== userId/);
  const batches = [{ _id: "own", id: "own", title: "Own batch", studentFee: 1000 }, { _id: "other", id: "other", title: "Other batch", studentFee: 9000 }];
  const bills = [{ _id: "own", studentPayments: [
    { id: "mine", studentId: "student-a", amount: 300, paidOn: "2026-01-01", method: "Cash", note: "private" },
    { id: "not-mine", studentId: "student-b", amount: 500, paidOn: "2026-01-02", method: "Cash" },
    { id: "trashed", studentId: "student-a", amount: 200, paidOn: "2026-01-03", method: "Cash", trashedAt: "yes" },
  ], payments: [{ id: "legacy", amount: 100, paidOn: "2026-01-04", method: "Card" }, { id: "unassigned", amount: 500, paidOn: "2026-01-04", method: "Cash" }], legacyAssignments: { legacy: "student-a" } }, { _id: "other", payments: [] }];
  const scoped = (rows) => ({ find: ({ _id }) => ({ toArray: async () => rows.filter((row) => _id.$in.includes(row._id)) }) });
  const profileBilling = load("src/lib/services/profile-billing.ts", {
    "server-only": {},
    "@/lib/models/billing": { billingCollection: () => scoped(bills) },
    "@/lib/models/mcq-exams": { mcqBatchesCollection: () => scoped(batches), mcqStudentIdsCollection: () => ({ findOne: async ({ _id }) => _id === "student-a" ? { _id } : null }) },
    "@/lib/models/student-account-links": { studentAccountLinks: () => ({ findOne: async ({ _id }) => _id === "account-one" ? { studentId: "student-a", batchIds: ["own"] } : _id === "stale" ? { studentId: "missing", batchIds: ["other"] } : null }) },
  });
  assert.deepEqual(await profileBilling.getProfileBilling("nobody"), { status: "unlinked" });
  assert.deepEqual(await profileBilling.getProfileBilling("stale"), { status: "unlinked" });
  const mine = await profileBilling.getProfileBilling("account-one");
  assert.equal(mine.status, "linked");
  assert.equal(mine.items.length, 1);
  assert.deepEqual(mine.items[0], { id: "own", title: "Own batch", fee: 1000, paid: 400, due: 600, credit: 0, payments: [{ id: "legacy", amount: 100, paidOn: "2026-01-04", method: "Card" }, { id: "mine", amount: 300, paidOn: "2026-01-01", method: "Cash" }] });
  console.log("PASS linked profile billing is limited to the verified student and linked batches");
  console.log("PASS anonymous, unauthorized, rate-limited and unlinked profile billing privacy");
})().catch((error) => { console.error(error); process.exitCode = 1; });
