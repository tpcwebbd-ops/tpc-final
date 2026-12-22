/*
|-----------------------------------------
| Assessment class and PDF isolation tests
|-----------------------------------------
*/
const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");
function load(path, imports) {
  const module = { exports: {} };
  const code = ts.transpileModule(fs.readFileSync(path, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  new Function("require", "module", "exports", code)((name) => Object.hasOwn(imports, name) ? imports[name] : require(name), module, module.exports);
  return module.exports;
}
const rules = load("src/lib/dashboard/mcq-exams.ts", {});
const rows = []; const files = new Map();
const match = (row, q) => Object.entries(q).every(([key, value]) => key === "pdfs" ? row.pdfs.length === value.$size : row[key] === value);
const collection = {
  findOne: async (q) => rows.find((row) => match(row, q)) ?? null,
  find: (q) => ({ sort: () => ({ toArray: async () => rows.filter((row) => match(row, q)) }) }),
  insertOne: async (row) => { rows.push(row); },
  updateOne: async (q, change) => { const row = rows.find((item) => match(item, q)); if (!row) return { matchedCount: 0 }; if (change.$set) Object.assign(row, change.$set); if (change.$push) row.pdfs.push(change.$push.pdfs); if (change.$pull) row.pdfs = row.pdfs.filter((pdf) => pdf.id !== change.$pull.pdfs.id); return { matchedCount: 1 }; },
  deleteOne: async (q) => { const index = rows.findIndex((row) => match(row, q)); if (index < 0) return { deletedCount: 0 }; rows.splice(index, 1); return { deletedCount: 1 }; },
};
let sequence = 0;
const model = {
  batchClasses: () => collection,
  storeClassPdf: async (bytes, name, batchId, classId) => { const id = String(++sequence); files.set(id, { bytes: Buffer.from(bytes), batchId, classId }); return id; },
  readClassPdf: async (id, batchId, classId) => { const file = files.get(id); return file?.batchId === batchId && file?.classId === classId ? file.bytes : null; },
  deleteClassPdf: async (id) => { files.delete(id); },
};
const service = load("src/lib/services/mcq-class-files.ts", {
  "server-only": {}, "@/lib/dashboard/mcq-exams": rules, "@/lib/models/mcq-class-files": model,
  "@/lib/models/mcq-exams": { mcqBatchesCollection: () => ({ findOne: async ({ _id }) => ["batch-a", "batch-b"].includes(_id) ? { _id } : null }) },
});
(async () => {
  const a = await service.createBatchClass("batch-a", "Class A");
  const b = await service.createBatchClass("batch-b", "Class B");
  const sibling = await service.createBatchClass("batch-a", "Class A2");
  const source = new File(["%PDF-1.4\nexample\n%%EOF"], "lesson.pdf", { type: "application/pdf" });
  const first = await service.uploadBatchClassPdf("batch-a", a.id, source);
  const second = await service.uploadBatchClassPdf("batch-a", a.id, source);
  assert.equal((await service.listBatchClasses("batch-a"))[0].pdfs.length, 2);
  assert.equal((await service.listBatchClasses("batch-b"))[0].pdfs.length, 0);
  assert.equal((await service.downloadBatchClassPdf("batch-a", a.id, first.id)).bytes.toString(), "%PDF-1.4\nexample\n%%EOF");
  await assert.rejects(service.downloadBatchClassPdf("batch-b", b.id, first.id), { status: 404 });
  await assert.rejects(service.downloadBatchClassPdf("batch-a", sibling.id, first.id), { status: 404 });
  await assert.rejects(service.removeBatchClassPdf("batch-a", sibling.id, first.id), { status: 404 });
  await assert.rejects(service.uploadBatchClassPdf("batch-b", a.id, source), { status: 404 });
  await assert.rejects(service.uploadBatchClassPdf("batch-a", a.id, new File(["not pdf"], "bad.pdf", { type: "application/pdf" })), { status: 400 });
  await assert.rejects(service.uploadBatchClassPdf("batch-a", a.id, new File([new Uint8Array(8 * 1024 * 1024 + 1)], "large.pdf", { type: "application/pdf" })), { status: 400 });
  await assert.rejects(service.uploadBatchClassPdf("batch-a", a.id, new File(["%PDF-"], "bad.txt", { type: "text/plain" })), { status: 400 });
  await assert.rejects(service.removeBatchClass("batch-a", a.id), { status: 409 });
  await service.removeBatchClassPdf("batch-a", a.id, first.id);
  await service.removeBatchClassPdf("batch-a", a.id, second.id);
  await service.removeBatchClass("batch-a", a.id);
  assert.equal(files.size, 0);
  let allow = false;
  const route = load("src/app/api/dashboard/mcq/v1/classes/route.ts", {
    "@/app/api/lib/mcq-exam-access": { authorizeMcqAdmin: async () => allow ? null : new Response(null, { status: 403 }), mcqJson: (value, status = 200) => Response.json(value, { status }), mcqError: (error) => Response.json({ error: error.message }, { status: error.status || 500 }) },
    "@/lib/dashboard/mcq-exams": rules,
    "@/lib/services/mcq-class-files": service,
  });
  for (const method of ["GET", "POST", "PATCH", "DELETE"]) {
    const response = await route[method](new Request("http://localhost/api/dashboard/mcq/v1/classes", { method }));
    assert.equal(response.status, 403);
  }
  allow = true;
  const uploaded = await service.uploadBatchClassPdf("batch-b", b.id, source);
  const response = await route.GET(new Request(`http://localhost/api/dashboard/mcq/v1/classes?batchId=batch-b&classId=${b.id}&fileId=${uploaded.id}`));
  assert.equal(response.status, 200); assert.match(response.headers.get("content-disposition"), /^attachment/); assert.equal(await response.text(), "%PDF-1.4\nexample\n%%EOF");
  console.log("PASS class isolation, PDF validation, permissions and download");
})().catch((error) => { console.error(error); process.exitCode = 1; });
