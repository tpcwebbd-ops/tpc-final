/* Profile route and persistence checks against isolated, in-memory collections. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");
const { ObjectId } = require("mongodb");

const imports = { "server-only": {} };
function load(path) {
  const code = ts.transpileModule(fs.readFileSync("src/" + path + ".ts", "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const exports = {};
  new Function("require", "exports", code)((name) => imports[name] ?? require(name), exports);
  imports["@/" + path] = exports;
  return exports;
}

let counter = 0;
const users = [
  { _id: new ObjectId(), name: "Sam", address: "Original", email: "sam@example.test", bio: "Hello" },
  { _id: new ObjectId(), id: "second" },
  { _id: new ObjectId(), id: "third" },
];
function find(filter) {
  if (filter.$or) return filter.$or.map(find).find(Boolean);
  return users.find((row) => (filter._id ? row._id.equals(filter._id) : row.id === filter.id));
}
const collection = {
  async findOne(filter, { projection }) {
    const row = find(filter);
    if (!row) return null;
    return { _id: row._id, ...Object.fromEntries(Object.keys(projection).map((key) => [key, row[key]])) };
  },
  async createIndex(keys, options) {
    assert.deepEqual(keys, { studentId: 1 });
    assert.ok(options.unique && options.sparse);
  },
  async findOneAndUpdate(filter, pipeline, options) {
    const row = find(filter);
    assert.equal(options.returnDocument, "after");
    const [field, id] = pipeline[0].$set.studentId.$ifNull;
    assert.equal(field, "$studentId");
    row.studentId ??= id;
    return { studentId: row.studentId };
  },
  async updateOne(filter, update) {
    const row = find(filter);
    if (row) Object.assign(row, update.$set);
    return { matchedCount: row ? 1 : 0 };
  },
};
imports["@/lib/db"] = { database: () => ({ collection: () => collection }) };
imports["@/lib/models/mcq-exams"] = {
  mcqCodeCountersCollection: () => ({
    async findOneAndUpdate(filter, update, options) {
      assert.deepEqual(filter, { _id: "student" });
      assert.deepEqual(update, { $inc: { value: 1 } });
      assert.ok(options.upsert && options.returnDocument === "after");
      return { value: ++counter };
    },
  }),
};
load("lib/dashboard/profile");
load("lib/models/auth");
const { nextStudentId } = load("lib/services/student-id");
const { getProfile } = load("lib/services/profile");
const account = { id: users[0]._id.toHexString(), email: users[0].email, name: "Fallback" };
let session = { user: account };
imports["@/app/api/lib/api-rate-limit"] = { rateLimitDistributed: async () => null };
imports["@/app/api/lib/auth"] = { auth: { api: { getSession: async () => session } } };
imports["@/app/api/lib/dashboard-authorization"] = { authorizeDashboardRequest: async () => ({ allowed: true }) };
const route = load("app/api/dashboard/profile/v1/route");
const url = "https://example.test/api/dashboard/profile/v1";
const read = async () => (await (await route.GET(new Request(url))).json()).profile;
const patch = (body) => route.PATCH(new Request(url, { method: "PATCH", body: JSON.stringify(body) }));

(async () => {
  const first = await read();
  assert.equal(first.studentId, "270001");
  assert.equal(first.address, "Original");
  assert.equal((await read()).studentId, first.studentId);
  assert.equal(counter, 1);
  assert.equal(await nextStudentId(), "270002");
  const parallel = await Promise.all(Array.from({ length: 8 }, () => getProfile({ id: "second" })));
  assert.ok(parallel.every((profile) => profile.studentId === "270003"));

  const contact = { parentsMobileNumber: "01700000000", whatsappNumber: "+880 1800-000000" };
  const personal = {
    name: "Student",
    studentClass: "5",
    fatherName: "Father",
    motherName: "Mother",
    dateOfBirth: "2012-02-29",
    religion: "Example",
    gender: "Other",
    location: "Dhaka",
    address: "Present",
    courierAddress: "Courier",
    houseNumber: "4B",
    houseName: "Home",
    cityRoadSector: "Road 3",
    policeStationPostOffice: "Local",
  };
  assert.equal((await patch(contact)).status, 200);
  assert.deepEqual(await read(), { ...first, ...contact });
  assert.equal((await patch({ ...personal, name: " Student " })).status, 200);
  assert.deepEqual(await read(), { ...first, ...contact, ...personal });
  for (const invalid of [
    {},
    null,
    { studentId: "123456" },
    { email: "other@example.test" },
    { name: " " },
    { gender: 4 },
    { address: { $set: "bad" } },
    { dateOfBirth: "2026-02-29" },
    { dateOfBirth: "2999-01-01" },
    { parentsMobileNumber: "abc" },
    { whatsappNumber: "12" },
    { bio: "a".repeat(2001) },
  ])
    assert.equal((await patch(invalid)).status, 400);
  assert.deepEqual(await read(), { ...first, ...contact, ...personal });
  assert.equal((await patch({ courierAddress: "" })).status, 200);
  assert.equal((await read()).courierAddress, "");
  assert.equal(users[1].address, undefined);
  session = null;
  assert.equal((await route.GET(new Request(url))).status, 401);
  assert.equal((await patch(contact)).status, 401);
  counter = 729998;
  assert.equal(await nextStudentId(), "999999");
  assert.equal(await getProfile({ id: "third" }), null);
  assert.equal((await getProfile(account)).studentId, "270001");
  console.log("PASS profile IDs, concurrent reads, partial edits, validation, session isolation and ID exhaustion");
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
