/* Regression checks for cross-batch enrollment requests. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");
function load(file, imports) {
  const target = { exports: {} };
  const code = ts.transpileModule(fs.readFileSync(file, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  new Function("require", "module", "exports", code)((name) => {
    if (!Object.hasOwn(imports, name)) throw new Error(`Unexpected dependency ${name}`);
    return imports[name];
  }, target, target.exports);
  return target.exports;
}
class McqExamError extends Error { constructor(status, message) { super(message); this.status = status; } }
const requests = Array.from({ length: 13 }, (_, i) => ({ _id: `${i}`, batchId: i % 2 ? "b" : "a", userId: `u${i}`, name: `Student ${i}`, mobile: i === 12 ? "01712345678" : undefined, amount: i === 12 ? 1500 : undefined, email: `s${i}@test.invalid`, status: i % 2 ? "approved" : "pending", requestedAt: `2026-12-${String(i + 1).padStart(2, "0")}` }));
const collection = {
  find: (filter) => {
    let rows = requests.filter((item) => !filter.status || item.status === filter.status).sort((a, b) => b.requestedAt.localeCompare(a.requestedAt));
    const cursor = { sort: () => cursor, skip: (count) => { rows = rows.slice(count); return cursor; }, limit: (count) => { rows = rows.slice(0, count); return cursor; }, toArray: async () => rows };
    return cursor;
  },
  countDocuments: async (filter) => requests.filter((item) => !filter.status || item.status === filter.status).length,
};
const service = load("src/lib/services/enrollment.ts", {
  "server-only": {}, "@/lib/dashboard/mcq-exams": { McqExamError },
  "@/lib/models/enrollment-requests": { enrollmentRequests: () => collection },
  "@/lib/models/mcq-exams": { mcqBatchesCollection: () => ({ find: ({ _id }) => ({ toArray: async () => _id.$in.map((id) => ({ id, title: `Batch ${id.toUpperCase()}` })) }) }) },
  "@/lib/models/student-account-links": {},
});
let signedIn = false, permitted = false, reviews = [];
const route = load("src/app/api/dashboard/mcq/v1/enrollment/route.ts", {
  "@/app/api/lib/auth": { auth: { api: { getSession: async () => signedIn ? { user: { id: "admin" } } : null } } },
  "@/app/api/lib/dashboard-authorization": { getDashboardAccessState: async () => ({}) },
  "@/app/api/lib/mcq-exam-access": { authorizeMcqAdmin: async () => signedIn ? null : new Response(null, { status: 401 }), mcqJson: (value, status = 200) => Response.json(value, { status }), mcqError: (error) => Response.json({ error: error.message }, { status: error.status || 500 }) },
  "@/lib/dashboard/permissions": { dashboardCan: () => permitted },
  "@/lib/services/enrollment": { ...service, reviewEnrollment: async (...args) => { reviews.push(args); } },
});
(async () => {
  const get = (query) => route.GET(new Request(`http://local/api/dashboard/mcq/v1/enrollment?${query}`));
  assert.equal((await get("all=true")).status, 401);
  signedIn = true;
  assert.equal((await get("all=true")).status, 403);
  permitted = true;
  const first = await (await get("all=true&page=1&pageSize=10")).json();
  assert.equal(first.total, 13); assert.equal(first.items.length, 10);
  assert.equal(first.items[0].mobile, "01712345678");
  assert.equal(first.items[0].amount, 1500);
  assert.equal(first.items[0].batchTitle, "Batch A"); assert.equal(first.items[1].batchTitle, "Batch B");
  assert.equal((await (await get("all=true&page=2&pageSize=10")).json()).items.length, 3);
  const pending = await (await get("all=true&status=pending")).json();
  assert.equal(pending.total, 7); assert.ok(pending.items.every((item) => item.status === "pending"));
  assert.equal((await get("all=true&status=invalid")).status, 400);
  assert.equal((await get("all=true&page=0")).status, 400);
  assert.equal((await get("all=true&pageSize=10000")).status, 400);
  const review = () => route.PATCH(new Request("http://local/api/dashboard/mcq/v1/enrollment", { method: "PATCH", body: JSON.stringify({ batchId: "a", userId: "u1", decision: "approved" }) }));
  permitted = false; assert.equal((await review()).status, 403); assert.equal(reviews.length, 0);
  permitted = true; assert.equal((await review()).status, 200);
  assert.deepEqual(reviews, [["a", "u1", "approved", "admin"]]);
  console.log("PASS protected cross-batch requests, pagination, filters and validation");
})().catch((error) => { console.error(error); process.exitCode = 1; });
