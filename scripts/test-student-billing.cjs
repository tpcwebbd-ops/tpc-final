/*
|-----------------------------------------
| Student billing and reconciliation regression tests
|-----------------------------------------
*/
const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");
function load(path, imports = {}) {
  const module = { exports: {} };
  const code = ts.transpileModule(fs.readFileSync(path, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  new Function("require", "module", "exports", code)((name) => Object.hasOwn(imports, name) ? imports[name] : require(name), module, module.exports);
  return module.exports;
}
const copy = (x) => x == null ? x : structuredClone(x);
const records = new Map();
const rows = [ { _id: "a", id: "a", title: "A", studentFee: 15000 }, { _id: "b", id: "b", title: "B", studentFee: 15000 } ];
const students = { a: [{ id: "s1", name: "One", mobile: "017" }, { id: "s2", name: "Two", mobile: "017" }, { id: "legacy:old", name: "Old", mobile: "019" }], b: [{ id: "s1", name: "One", mobile: "017" }] };
const collection = {
  findOne: async ({ _id }) => copy(records.get(_id)),
  find: () => ({ toArray: async () => [...records.values()].map(copy) }),
  insertOne: async (record) => { if (records.has(record._id)) throw Object.assign(new Error("duplicate"), { code: 11000 }); records.set(record._id, copy(record)); },
  replaceOne: async (filter, value) => { const previous = records.get(filter._id); if (!previous || previous.version !== filter.version) return { matchedCount: 0 }; records.set(filter._id, copy({ ...value, _id: filter._id })); return { matchedCount: 1 }; },
};
const batches = { findOne: async ({ _id }) => copy(rows.find((r) => r._id === _id)), find: () => ({ sort: () => ({ toArray: async () => copy(rows) }) }) };
const contract = load("src/lib/dashboard/billing.ts");
const legacyService = load("src/lib/services/billing.ts", { "server-only": {}, "@/lib/dashboard/billing": contract, "@/lib/models/billing": { billingCollection: () => collection }, "@/lib/models/mcq-exams": { mcqBatchesCollection: () => batches }, "@/lib/services/mcq-exams": { mcqBatchOptions: async () => rows } });
const service = load("src/lib/services/student-billing.ts", { "server-only": {}, "@/lib/dashboard/billing": contract, "@/lib/models/billing": { billingCollection: () => collection }, "@/lib/models/mcq-exams": { mcqBatchesCollection: () => batches }, "@/lib/services/billing": legacyService, "@/lib/services/mcq-exams": { mcqBatchStudents: async (id) => ({ students: students[id] }) } });
const payment = { amount: 5000, paidOn: "2026-01-01", method: "Cash", payer: "Parent", note: "" };
const input = (batchId, studentId, version, rest = {}) => ({ batchId, studentId, version, ...rest });
(async () => {
  const legacy = { id: "old-payment", amount: 3000, paidOn: "2026-01-01", method: "Cash", payer: "One", note: "", createdAt: "2026-01-01", updatedAt: "2026-01-01" };
  records.set("a", { _id: "a", fee: 12000, payments: [legacy], version: 1 });
  let [a,b] = await service.listStudentBills();
  assert.equal(a.unassigned.length, 1); assert.equal(a.students.find((s) => s.id === "s1").paid, 0); assert.equal(a.legacyFee, 12000);
  await assert.rejects(service.mutateStudentBill(input("a", "legacy:old", 1, payment), "POST"), { status: 409 });
  await assert.rejects(service.mutateStudentBill(input("b", "s2", 0, payment), "POST"), { status: 404 });
  a = await service.mutateStudentBill(input("a", "s1", 1, { action: "assign", paymentId: legacy.id }), "PATCH");
  assert.equal(a.unassigned.length, 0); assert.equal(a.students.find((s) => s.id === "s1").paid, 3000);
  a = await service.mutateStudentBill(input("a", "s1", 2, payment), "POST");
  let one = a.students.find((s) => s.id === "s1"); assert.equal(one.paid, 8000); assert.equal(one.due, 7000);
  const newPayment = one.payments.find((p) => !p.legacy);
  await assert.rejects(service.mutateStudentBill(input("a", "s2", 3, { paymentId: newPayment.id }), "DELETE"), { status: 404 });
  a = await service.mutateStudentBill(input("a", "s1", 3, { paymentId: newPayment.id }), "DELETE");
  one = a.students.find((s) => s.id === "s1"); assert.equal(one.paid, 3000); assert.equal(one.due, 12000); assert.ok(one.payments.find((p) => p.id === newPayment.id).trashedAt);
  a = await service.mutateStudentBill(input("a", "s1", 4, { action: "restore", paymentId: newPayment.id }), "PATCH"); assert.equal(a.students.find((s) => s.id === "s1").paid, 8000);
  a = await service.mutateStudentBill(input("a", "s1", 5, { action: "edit", paymentId: newPayment.id, ...payment, amount: 6000 }), "PATCH"); assert.equal(a.students.find((s) => s.id === "s1").paid, 9000);
  a = await service.mutateStudentBill(input("a", "s1", 6, { paymentId: legacy.id }), "DELETE"); assert.equal(a.students.find((s) => s.id === "s1").paid, 6000);
  a = await service.mutateStudentBill(input("a", "s1", 7, { action: "restore", paymentId: legacy.id }), "PATCH"); assert.equal(a.students.find((s) => s.id === "s1").paid, 9000);
  await assert.rejects(service.mutateStudentBill(input("a", "s1", 7, payment), "POST"), { status: 409 });
  await assert.rejects(service.mutateStudentBill(input("a", "s1", 8, { ...payment, amount: 1.5 }), "POST"), { status: 400 });
  const race = await Promise.allSettled([service.mutateStudentBill(input("a", "s1", 8, payment), "POST"), service.mutateStudentBill(input("a", "s1", 8, payment), "POST")]);
  assert.equal(race.filter((r) => r.status === "fulfilled").length, 1); assert.equal(race.filter((r) => r.status === "rejected" && r.reason.status === 409).length, 1);
  [a,b] = await service.listStudentBills(); assert.equal(a.students.find((s) => s.id === "s1").paid, 14000); assert.equal(b.students[0].paid, 0); assert.equal(records.get("a").fee, 12000); assert.equal(records.get("a").payments[0].id, legacy.id);
  const next = await legacyService.saveBatchBill({ batchId: "a", version: 9, fee: 13000 }, "PATCH"); assert.equal(next.studentPayments.length, 2); assert.equal(next.legacyAssignments[legacy.id], "s1");
  students.a = [students.a[1], students.a[2], { id: "s3", name: "One corrected", mobile: "017" }];
  const transferred = await service.mutateStudentBill(input("a", "s3", 10, { action: "transfer", fromStudentId: "s1" }), "PATCH");
  assert.equal(transferred.students.some((s) => s.id === "s1"), false);
  assert.equal(transferred.students.find((s) => s.id === "s3").paid, 14000);
  assert.equal(records.get("a").legacyAssignments[legacy.id], "s3");
  const review = await service.mutateStudentBill(input("a", "s3", 11, { action: "unassign", paymentId: legacy.id }), "PATCH");
  assert.equal(review.unassigned.length, 1);
  assert.equal(review.students.find((s) => s.id === "s3").paid, 11000);
  const display = load("src/lib/dashboard/billing-view.ts");
  const multi = [review, { ...b, students: [{ ...b.students[0], id: "s3", paid: 500, due: 14500 }] }];
  const summary = display.billingViewSummary(multi);
  assert.equal(summary.identifiedStudents, 2);
  assert.equal(summary.participants, 4);
  assert.equal(summary.paid, BigInt(11500));
  assert.equal(display.billingViewSummary([multi[1]]).paid, BigInt(500));
  assert.deepEqual(display.filterBillingStudents(review.students, "corrected", "due").map((s) => s.id), ["s3"]);
  assert.equal(display.filterBillingStudents(review.students, "", "review").length, 1);
  const page = display.billingPage(Array.from({ length: 31 }, (_, index) => index), 10, 10);
  assert.equal(page.page, 4); assert.deepEqual(page.items, [30]);
  let reportBook;
  const XLSX = require("xlsx");
  const report = load("src/app/dashboard/billing-and-report/student-report.ts", { "@/lib/dashboard/billing": contract, xlsx: { ...XLSX, writeFile: (book) => { reportBook = book; } } });
  await report.downloadStudentBillingReport([review]);
  const reportRows = XLSX.utils.sheet_to_json(reportBook.Sheets["Student balances"], { header: 1 });
  assert.equal(reportRows.find((row) => row[1] === "s3")[6], 11000);
  assert.equal(XLSX.utils.sheet_to_json(reportBook.Sheets["Legacy review"], { header: 1 })[1][3], 3000);
  let allowed = false;
  const route = load("src/app/api/dashboard/billing-and-report/v1/students/route.ts", { "@/app/api/lib/auth": { auth: { api: { getSession: async () => ({ user: {} }) } } }, "@/app/api/lib/dashboard-authorization": { authorizeDashboardRequest: async (_session, _path, method) => ({ allowed, state: { message: method } }) }, "@/lib/services/billing": legacyService, "@/lib/services/student-billing": service });
  for (const method of ["GET", "POST", "PATCH", "DELETE"]) assert.equal((await route[method](new Request("http://localhost/", { method }))).status, 403);
  allowed = true; assert.equal((await route.GET(new Request("http://localhost/"))).status, 200);
  console.log("PASS student balances, trash, restoration, reconciliation, isolation, authorization and concurrent changes");
})().catch((error) => { console.error(error); process.exitCode = 1; });
