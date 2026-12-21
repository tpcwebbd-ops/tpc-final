/* Exercise the billing handlers and report without writing to a live dashboard. */
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import ts from "typescript";
import * as XLSX from "xlsx";

const loadDependency = createRequire(import.meta.url);

function load(file, imports = {}) {
  const target = { exports: {} };
  const compiled = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  new Function("require", "module", "exports", compiled)(
    (name) => (Object.hasOwn(imports, name) ? imports[name] : loadDependency(name)),
    target,
    target.exports,
  );
  return target.exports;
}

const batches = [
  { id: "a", title: "Batch A", shortCode: "A" },
  { id: "b", title: "Batch B", shortCode: "B" },
];
const records = new Map();
const collection = {
  find: ({ _id }) => ({ toArray: async () => structuredClone(_id.$in.map((id) => records.get(id)).filter(Boolean)) }),
  findOne: async ({ _id }) => structuredClone(records.get(_id)),
  insertOne: async (row) => {
    if (records.has(row._id)) throw Object.assign(new Error("Duplicate"), { code: 11000 });
    records.set(row._id, structuredClone(row));
  },
  replaceOne: async ({ _id, version }, row) => {
    if (records.get(_id)?.version !== version) return { matchedCount: 0 };
    records.set(_id, { _id, ...structuredClone(row) });
    return { matchedCount: 1 };
  },
};
const billing = load("src/lib/dashboard/billing.ts");
const service = load("src/lib/services/billing.ts", {
  "server-only": {},
  "@/lib/dashboard/billing": billing,
  "@/lib/models/billing": { billingCollection: () => collection },
  "@/lib/models/mcq-exams": {
    mcqBatchesCollection: () => ({ findOne: async ({ _id }) => batches.find((b) => b.id === _id) }),
  },
  "@/lib/services/mcq-exams": { mcqBatchOptions: async () => batches },
});
let session = null;
let allowed = false;
const route = load("src/app/api/dashboard/billing-and-report/v1/route.ts", {
  "@/app/api/lib/auth": { auth: { api: { getSession: async () => session } } },
  "@/app/api/lib/dashboard-authorization": { authorizeDashboardRequest: async () => ({ allowed, state: {} }) },
  "@/lib/services/billing": service,
});
const request = (method, body) =>
  route[method](
    new Request("https://example.test/api/dashboard/billing-and-report/v1", { method, body: JSON.stringify(body) }),
  );
async function list() {
  const response = await request("GET");
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("Cache-Control"), "private, no-store");
  return (await response.json()).items;
}
const first = { batchId: "a", version: 0, amount: 10000, paidOn: "2025-01-10", method: "Cash", payer: "রহিম" };

(async () => {
  assert.equal((await request("GET")).status, 401);
  session = { user: { id: "admin" } };
  assert.equal((await request("POST", first)).status, 403);
  allowed = true;
  assert.deepEqual(billing.billingTotals(await list()), { fee: 30000, paid: 0, due: 30000, count: 0 });
  for (const invalid of [
    { amount: 0 },
    { amount: -1 },
    { amount: 1.5 },
    { amount: 15001 },
    { paidOn: "2025-02-30" },
    { paidOn: "2999-01-01" },
    { method: "invalid" },
  ]) {
    assert.equal((await request("POST", { ...first, ...invalid })).status, 400);
  }
  assert.equal((await request("POST", { ...first, batchId: "fake" })).status, 404);
  assert.equal(records.size, 0);
  console.log("PASS private API, validation and quiz batch lookup");

  const concurrent = await Promise.all([request("POST", first), request("POST", first)]);
  assert.deepEqual(concurrent.map((r) => r.status).sort(), [201, 409]);
  const [partial] = await list();
  assert.deepEqual(billing.balance(partial), { fee: 15000, paid: 10000, due: 5000, status: "Partial" });
  assert.equal((await request("PATCH", { batchId: "a", version: 1, fee: 9999 })).status, 400);
  const second = { ...first, version: 1, amount: 5000, paidOn: "2025-02-10", payer: undefined, note: "Reference 2" };
  assert.equal((await request("POST", second)).status, 201);
  assert.equal((await request("POST", second)).status, 409);
  batches[0].title = "Renamed batch";
  const [paid, other] = await list();
  assert.equal(paid.title, "Renamed batch");
  assert.deepEqual(billing.balance(paid), { fee: 15000, paid: 15000, due: 0, status: "Paid" });
  assert.deepEqual(
    paid.payments.map((p) => p.amount),
    [10000, 5000],
  );
  assert.equal(billing.balance(other).due, 15000);
  assert.equal((await request("POST", { ...second, version: 2, amount: 1 })).status, 400);
  console.log("PASS installments, reload, rename, batch isolation, conflicts and overpayment prevention");

  const paymentId = paid.payments[0].id;
  assert.equal((await request("PATCH", { ...first, batchId: "b", paymentId })).status, 404);
  assert.equal((await request("PATCH", { ...first, paymentId, version: 2, amount: 9000 })).status, 200);
  assert.equal((await request("PATCH", { batchId: "a", version: 3, fee: 16000 })).status, 200);
  const [edited] = await list();
  assert.equal(edited.payments[0].id, paymentId);
  assert.deepEqual(edited.payments[1], paid.payments[1]);
  assert.deepEqual(billing.balance(edited), { fee: 16000, paid: 14000, due: 2000, status: "Partial" });
  console.log("PASS payment corrections and course fee updates");

  let workbook;
  const report = load("src/app/dashboard/billing-and-report/report.ts", {
    "@/lib/dashboard/billing": billing,
    xlsx: {
      ...XLSX,
      writeFile: (book) => {
        workbook = XLSX.read(XLSX.write(book, { type: "buffer", bookType: "xlsx" }), { type: "buffer" });
      },
    },
  });
  await report.downloadBillingReport([edited]);
  const rows = (sheet) => XLSX.utils.sheet_to_json(workbook.Sheets[sheet], { header: 1 });
  assert.deepEqual(rows("Batch balances").at(-1).slice(2, 6), [16000, 14000, 2000, 2]);
  assert.equal(rows("Payment history").length, 3);
  assert.equal(rows("Payment history")[1][6], "রহিম");
  await report.downloadBillingReport(await list());
  assert.deepEqual(rows("Batch balances").at(-1).slice(2, 6), [31000, 14000, 17000, 2]);
  console.log("PASS single-batch and combined Excel reports including Bengali payer names");
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
