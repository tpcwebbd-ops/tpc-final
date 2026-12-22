/* Public MCQ regression checks. All database operations use isolated in-memory collections. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { randomUUID } = require("node:crypto");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const ts = require("typescript");
const loading = { LoadingState: () => React.createElement("div", { role: "status" }, "Loading") };

function load(file, imports = {}) {
  const module = { exports: {} };
  const code = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  new Function("require", "module", "exports", code)(
    (id) => (Object.hasOwn(imports, id) ? imports[id] : id === "@/lib/dashboard/mcq-exams" ? rules : require(id)),
    module,
    module.exports,
  );
  return module.exports;
}
const clone = (value) => structuredClone(value);
const pathValue = (row, path) => path.split(".").reduce((value, key) => value?.[key], row);
function matches(row, filter) {
  return Object.entries(filter).every(([key, expected]) => {
    if (key === "$or") return expected.some((condition) => matches(row, condition));
    const value = pathValue(row, key);
    if (expected instanceof RegExp)
      return Array.isArray(value) ? value.some((item) => expected.test(item)) : expected.test(value ?? "");
    if (expected && typeof expected === "object") {
      if ("$exists" in expected) return (value !== undefined) === expected.$exists;
      if ("$regex" in expected) return new RegExp(expected.$regex, expected.$options ?? "").test(value ?? "");
      if ("$nin" in expected) return !expected.$nin.includes(value);
      if ("$ne" in expected) return value !== expected.$ne;
      if ("$in" in expected) return Array.isArray(value) ? value.some((item) => expected.$in.includes(item)) : expected.$in.includes(value);
      if ("$gt" in expected) return value > expected.$gt;
      if ("$gte" in expected && !(value >= expected.$gte)) return false;
      if ("$lt" in expected && !(value < expected.$lt)) return false;
      if ("$gte" in expected || "$lt" in expected) return true;
    }
    return expected === null ? value == null : Array.isArray(value) ? value.includes(expected) : value === expected;
  });
}
function collection() {
  const store = { rows: [], failInsert: false, failDelete: false };
  function update(filter, changes, options = {}) {
    let row = store.rows.find((item) => matches(item, filter));
    if (!row && options.upsert) {
      row = { ...clone(filter), ...clone(changes.$setOnInsert) };
      store.rows.push(row);
    }
    if (!row) return null;
    Object.assign(row, clone(changes.$set ?? {}));
    for (const [key, amount] of Object.entries(changes.$inc ?? {})) row[key] = (row[key] ?? 0) + amount;
    return clone(row);
  }
  const expression = (row, value, vars = {}) => {
    if (typeof value === "string" && value.startsWith("$$")) return pathValue(vars, value.slice(2));
    if (typeof value === "string" && value.startsWith("$")) return pathValue(row, value.slice(1));
    if (value && typeof value === "object" && "$eq" in value)
      return expression(row, value.$eq[0], vars) === expression(row, value.$eq[1], vars);
    if (value && typeof value === "object" && "$cond" in value) {
      const [condition, yes, no] = value.$cond;
      return expression(row, expression(row, condition, vars) ? yes : no, vars);
    }
    if (value && typeof value === "object" && "$map" in value) {
      const map = value.$map;
      return expression(row, map.input, vars).map((item) => expression(row, map.in, { ...vars, [map.as]: item }));
    }
    if (value && typeof value === "object" && "$sum" in value)
      return expression(row, value.$sum, vars).reduce((a, b) => a + b, 0);
    if (value && typeof value === "object" && "$divide" in value) {
      const [a, b] = value.$divide.map((v) => expression(row, v, vars));
      return a / b;
    }
    if (value && typeof value === "object" && "$multiply" in value)
      return value.$multiply.map((v) => expression(row, v, vars)).reduce((a, b) => a * b, 1);
    if (value && typeof value === "object" && "$ifNull" in value) {
      const [candidate, fallback] = value.$ifNull;
      return expression(row, candidate, vars) ?? expression(row, fallback, vars);
    }
    if (value && typeof value === "object" && "$size" in value) return expression(row, value.$size).length;
    if (Array.isArray(value)) return value.map((item) => expression(row, item));
    if (value && typeof value === "object")
      return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, expression(row, item)]));
    return value;
  };
  return Object.assign(store, {
    findOne: async (filter) => clone(store.rows.find((row) => matches(row, filter)) ?? null),
    updateOne: async (filter, changes, options) => ({ modifiedCount: update(filter, changes, options) ? 1 : 0 }),
    updateMany: async (filter, changes) => {
      const rows = store.rows.filter((item) => matches(item, filter));
      for (const row of rows) update({ _id: row._id }, changes);
      return { matchedCount: rows.length };
    },
    findOneAndUpdate: async (filter, changes, options) => update(filter, changes, options),
    async bulkWrite(operations) {
      for (const { insertOne, updateOne } of operations) {
        if (insertOne) await store.insertOne(insertOne.document);
        else await store.updateOne(updateOne.filter, updateOne.update);
      }
    },
    deleteOne: async (filter) => {
      const index = store.rows.findIndex((row) => matches(row, filter));
      if (index < 0) return { deletedCount: 0 };
      store.rows.splice(index, 1);
      return { deletedCount: 1 };
    },
    deleteMany: async (filter) => {
      if (store.failDelete) throw new Error("Synthetic delete failure");
      const count = store.rows.length;
      store.rows = store.rows.filter((row) => !matches(row, filter));
      return { deletedCount: count - store.rows.length };
    },
    insertOne: async (row) => {
      if (store.failInsert) throw new Error("Synthetic insert failure");
      if (store.rows.some((item) => item._id === row._id)) throw Object.assign(new Error("Duplicate"), { code: 11000 });
      store.rows.push(clone(row));
      return { insertedId: row._id };
    },
    countDocuments: async (filter) => store.rows.filter((row) => matches(row, filter)).length,
    find(filter) {
      let order = {},
        collation,
        skip = 0,
        limit = Infinity;
      return {
        sort(value) {
          order = value;
          return this;
        },
        collation(value) {
          collation = value;
          return this;
        },
        skip(value) {
          skip = value;
          return this;
        },
        limit(value) {
          limit = value;
          return this;
        },
        async toArray() {
          return clone(
            store.rows
              .filter((row) => matches(row, filter))
              .sort((a, b) => {
                for (const [key, direction] of Object.entries(order))
                  if (a[key] !== b[key]) {
                    const comparison =
                      collation && typeof a[key] === "string" && typeof b[key] === "string"
                        ? a[key].localeCompare(b[key], "en", { sensitivity: "base", numeric: true })
                        : a[key] > b[key]
                          ? 1
                          : -1;
                    if (comparison) return comparison * direction;
                  }
                return 0;
              })
              .slice(skip, skip + limit),
          );
        },
      };
    },
    aggregate(pipeline, options) {
      let rows = clone(store.rows);
      for (const stage of pipeline) {
        if (stage.$match) rows = rows.filter((row) => matches(row, stage.$match));
        if (stage.$lookup)
          rows = rows.map((row) => ({
            ...row,
            [stage.$lookup.as]: clone(
              exams.rows.filter(
                (exam) => pathValue(row, stage.$lookup.localField) === pathValue(exam, stage.$lookup.foreignField),
              ),
            ),
          }));
        if (stage.$addFields)
          rows = rows.map((row) => ({
            ...row,
            ...Object.fromEntries(
              Object.entries(stage.$addFields).map(([key, value]) => [key, expression(row, value)]),
            ),
          }));
        if (stage.$sort)
          rows.sort((a, b) => {
            for (const [key, dir] of Object.entries(stage.$sort)) {
              const av = pathValue(a, key),
                bv = pathValue(b, key);
              if (av !== bv) {
                const comparison =
                  options?.collation && typeof av === "string" && typeof bv === "string"
                    ? av.localeCompare(bv, "en", { sensitivity: "base", numeric: true })
                    : av > bv
                      ? 1
                      : -1;
                if (comparison) return comparison * dir;
              }
            }
            return 0;
          });
        if (stage.$unwind) {
          const field = stage.$unwind.slice(1);
          rows = rows.flatMap((row) => row[field].map((item) => ({ ...row, [field]: item })));
        }
        if (stage.$group) {
          const groups = new Map();
          for (const row of rows) {
            const _id = expression(row, stage.$group._id),
              key = JSON.stringify(_id);
            const target = groups.get(key) ?? { _id };
            for (const [field, accumulator] of Object.entries(stage.$group))
              if (field !== "_id") {
                if ("$sum" in accumulator) target[field] = (target[field] ?? 0) + expression(row, accumulator.$sum);
                else if ("$first" in accumulator) {
                  if (!(field in target)) target[field] = expression(row, accumulator.$first);
                } else if ("$avg" in accumulator) {
                  const values = target[`__${field}`] ?? [];
                  values.push(expression(row, accumulator.$avg));
                  target[`__${field}`] = values;
                  target[field] = values.reduce((a, b) => a + b, 0) / values.length;
                } else if ("$addToSet" in accumulator) {
                  const values = target[field] ?? [];
                  const value = expression(row, accumulator.$addToSet);
                  if (!values.includes(value)) values.push(value);
                  target[field] = values;
                } else throw new Error("Unsupported accumulator");
              }
            groups.set(key, target);
          }
          rows = [...groups.values()];
        }
        if (stage.$count) rows = rows.length ? [{ [stage.$count]: rows.length }] : [];
        if (stage.$facet) {
          const base = rows;
          rows = [
            Object.fromEntries(
              Object.entries(stage.$facet).map(([key, stages]) => {
                let subset = base;
                for (const part of stages) {
                  if (part.$skip !== undefined) subset = subset.slice(part.$skip);
                  if (part.$limit !== undefined) subset = subset.slice(0, part.$limit);
                  if (part.$count) subset = subset.length ? [{ [part.$count]: subset.length }] : [];
                }
                return [key, subset];
              }),
            ),
          ];
        }
      }
      return { toArray: async () => rows };
    },
  });
}
const rules = load("src/lib/dashboard/mcq-exams.ts");
const social = load("src/lib/pages/social-metadata.ts", {
  "server-only": {},
  "@/app/api/lib/canonical-app-url": { getCanonicalAppUrl: () => new URL("https://www.tpc-eng.com") },
});
const previews = load("src/lib/pages/mcq-metadata.ts", {
  "server-only": {},
  "@/lib/pages/social-metadata": social,
});
const exams = collection(),
  batches = collection(),
  accounts = collection(),
  attempts = collection(),
  profiles = collection(),
  studentIds = collection(),
  users = collection(),
  codeCounters = collection(),
  shareAliases = collection(),
  batchLinks = collection();
const insertBatchLink = batchLinks.insertOne;
batchLinks.insertOne = async (row) => {
  if (batchLinks.rows.some((item) => item.batchId === row.batchId && item.examId === row.examId))
    throw Object.assign(new Error("Duplicate batch assessment"), { code: 11000 });
  return insertBatchLink(row);
};
const insertShareAlias = shareAliases.insertOne;
shareAliases.insertOne = async (row) => {
  if (shareAliases.rows.some((item) => item.examId === row.examId))
    throw Object.assign(new Error("Duplicate exam alias"), { code: 11000 });
  return insertShareAlias(row);
};
const service = load("src/lib/services/mcq-exams.ts", {
  "server-only": {},
  "@/lib/services/student-id": load("src/lib/services/student-id.ts", {
    "server-only": {},
    "@/lib/models/mcq-exams": { mcqCodeCountersCollection: () => codeCounters },
  }),
  "@/lib/models/auth": { usersCollection: () => users },
  "@/lib/dashboard/mcq-exams": rules,
  "@/lib/models/mcq-exams": {
    ensureMcqIndexes: async () => {},
    mcqExamsCollection: () => exams,
    mcqBatchesCollection: () => batches,
    mcqAccountsCollection: () => accounts,
    mcqAttemptsCollection: () => attempts,
    mcqStudentProfilesCollection: () => profiles,
    mcqStudentIdsCollection: () => studentIds,
    withMcqTransaction: async (work) => {
      const snapshot = clone([profiles.rows, attempts.rows, accounts.rows, studentIds.rows]);
      try {
        return await work({});
      } catch (error) {
        [profiles.rows, attempts.rows, accounts.rows, studentIds.rows] = snapshot;
        throw error;
      }
    },
    mcqCodeCountersCollection: () => codeCounters,
    mcqShareAliasesCollection: () => shareAliases,
    mcqBatchLinksCollection: () => batchLinks,
  },
});
const input = (count = 2, maxAttempts) => ({
  title: "MCQ practice",
  ...(maxAttempts === undefined ? {} : { maxAttempts }),
  questions: Array.from({ length: count }, (_, index) => ({
    id: `q-${index}`,
    question: `Question ${index + 1}`,
    options: index % 2 ? ["One", "Two", "Three"] : ["One", "Two", "Three", "Four"],
    correctOptionIndex: index % 2,
  })),
});
let now = Date.parse("2026-11-11T06:00:00.000Z");
const RealDate = Date;
global.Date = class extends RealDate {
  constructor(value) {
    super(value === undefined ? now : value);
  }
  static now() {
    return now;
  }
};
let passed = 0;
const check = async (title, run) => {
  await run();
  passed++;
  console.log(`PASS ${title}`);
};
const register = (mobile = "01712345678", name = "Test Student") => ({ name, mobile, attemptId: randomUUID() });
async function finish(exam, token, registration = register(), batchCode) {
  let state = await service.startMcqExam(exam.slug, token, registration, batchCode);
  while (state.status === "in-progress") {
    now += 1500;
    state = await service.answerMcqQuestion(
      exam.slug,
      token,
      {
        attemptId: state.attempt.id,
        questionIndex: state.attempt.questionIndex,
        answer: state.attempt.questionIndex % 2,
      },
      batchCode,
    );
  }
  return state.result;
}
(async () => {
  await check("question marks default to two, accept editable decimal values, and reject invalid weights", async () => {
    assert.equal(rules.validateMcqExam(input()).questions[0].marks, 2);
    for (const marks of [0.01, 0.1, 1, 2, 2.5, 100]) {
      const value = input();
      value.questions[0].marks = marks;
      assert.equal(rules.validateMcqExam(value).questions[0].marks, marks);
    }
    for (const marks of [0, -1, 100.01, 1.001, NaN, Infinity, null, "2", true]) {
      const value = input();
      value.questions[0].marks = marks;
      assert.throws(() => rules.validateMcqExam(value), { status: 400 });
    }
  });
  await check("existing quizzes remain unassigned until a real batch is created", async () => {
    const legacy = await service.saveMcqExam(input(1));
    const result = await finish(legacy, "legacy-unassigned");
    const listing = await service.listMcqBatches(1);
    assert.equal(listing.total, 0);
    assert.equal(listing.unassigned, 1);
    assert.equal((await service.getMcqExam(legacy.id)).batchId, null);
    assert.equal((await service.mcqExamResult(legacy.id, result.id)).id, result.id);
    assert.deepEqual(await service.mcqBatchOptions(), []);
  });
  await check("batches group many quizzes and their completed results without changing quiz links", async () => {
    const firstBatch = await service.saveMcqBatch({ title: "Batch One" });
    const secondBatch = await service.saveMcqBatch({ title: "Batch Two" });
    const firstQuiz = await service.saveMcqExam(input(2));
    const secondQuiz = await service.saveMcqExam({ ...input(1), batchId: firstBatch.id });
    const original = await finish(firstQuiz, "batch-result-a", register("01711111111", "Same student"));
    const assigned = await service.assignMcqExam(firstQuiz.id, firstBatch.id);
    const firstCode = (await service.mcqBatchOptions()).find((batch) => batch.id === firstBatch.id).shortCode;
    await finish(firstQuiz, "batch-result-d", register("01711111111", "Same student"), firstCode);
    await finish(secondQuiz, "batch-result-b", register("01711111111", "Same student"), firstCode);
    await finish(secondQuiz, "batch-result-c", register("01811111111", "Another student"), firstCode);
    assert.equal(assigned.slug, firstQuiz.slug);
    assert.equal((await service.mcqExamResult(firstQuiz.id, original.id)).score, original.score);
    const overview = await service.listMcqBatches(1);
    const group = overview.items.find((item) => item.id === firstBatch.id);
    assert.equal(group.quizCount, 2);
    assert.equal(group.questionCount, 3);
    assert.equal(group.students, 2);
    assert.equal(group.completedAttempts, 3);
    assert.equal((await service.listMcqExams(1, firstBatch.id)).total, 2);
    const results = await service.mcqExamResults(undefined, 1, { batchId: firstBatch.id });
    assert.equal(results.total, 3);
    assert.equal(results.participants, 2);
    assert.ok(results.items.every((item) => item.batchTitle === "Batch One"));
    await service.assignMcqExam(firstQuiz.id, secondBatch.id);
    assert.equal((await service.mcqExamResults(undefined, 1, { batchId: firstBatch.id })).total, 3);
    assert.equal((await service.mcqExamResults(undefined, 1, { batchId: secondBatch.id })).total, 0);
    assert.equal((await service.getMcqExam(firstQuiz.id)).slug, firstQuiz.slug);
    await assert.rejects(() => service.assignMcqExam(firstQuiz.id, "missing-batch"), { status: 404 });
    assert.equal((await service.getMcqExam(firstQuiz.id)).batchId, secondBatch.id);
  });
  await check("monthly tests and practice quizzes can be shared across batches", async () => {
    const a = await service.saveMcqBatch({ title: "Shared A" });
    const b = await service.saveMcqBatch({ title: "Shared B" });
    const monthly = await service.saveMcqExam({ ...input(1), kind: "monthly" });
    assert.deepEqual(monthly.batchIds, []);
    await service.assignMcqExam(monthly.id, a.id, "add");
    await service.assignMcqExam(monthly.id, b.id, "add");
    const sharedCodes = await service.mcqBatchOptions();
    await finish(
      monthly,
      "shared-monthly",
      register("01611111111", "Shared Student"),
      sharedCodes.find((x) => x.id === a.id).shortCode,
    );
    await finish(
      monthly,
      "shared-monthly-b",
      register("01611111111", "Shared Student"),
      sharedCodes.find((x) => x.id === b.id).shortCode,
    );
    const sharedCards = (await service.listMcqBatches(1)).items.filter((item) => [a.id, b.id].includes(item.id));
    assert.ok(
      sharedCards.every(
        (item) => item.students === 1 && item.topStudent?.name === "Shared Student" && item.topStudent?.average === 100,
      ),
    );
    assert.deepEqual((await service.getMcqExam(monthly.id)).batchIds, [a.id, b.id]);
    assert.ok((await service.listMcqExams(1, b.id, "monthly")).items.some((item) => item.id === monthly.id));
    assert.ok(!(await service.listMcqExams(1, b.id, "practice")).items.some((item) => item.id === monthly.id));
    await service.assignMcqExam(monthly.id, a.id, "remove");
    assert.deepEqual((await service.getMcqExam(monthly.id)).batchIds, [b.id]);
    assert.equal((await service.getMcqExam(monthly.id)).batchId, b.id);
    await service.assignMcqExam(monthly.id, b.id, "remove");
    assert.equal((await service.getMcqExam(monthly.id)).batchId, null);
  });
  await check("batch weekly schedules persist independently and reject invalid days", async () => {
    const a = await service.saveMcqBatch({ title: "Schedule A", studentFee: 2500 });
    const b = await service.saveMcqBatch({ title: "Schedule B" });
    const saved = await service.saveMcqBatchClassDays(a.id, [6, 1, 3]);
    assert.deepEqual(saved.classDays, [1, 3, 6]);
    assert.equal(saved.studentFee, 2500);
    assert.deepEqual((await service.listMcqBatches(1)).items.find((item) => item.id === a.id).classDays, [1, 3, 6]);
    assert.equal((await service.listMcqBatches(1)).items.find((item) => item.id === b.id).classDays, undefined);
    assert.deepEqual((await service.saveMcqBatchClassDays(a.id, [])).classDays, []);
    for (const days of [[7], [-1], [1, 1], ["1"], null])
      await assert.rejects(() => service.saveMcqBatchClassDays(a.id, days), { status: 400 });
    await assert.rejects(() => service.saveMcqBatchClassDays("missing-batch", [1]), { status: 404 });
    const week = load("src/lib/dashboard/mcq-class-schedule.ts").classWeek;
    assert.equal(week(new Date("2026-12-25T18:00:00Z"))[0].date, "2026-12-26");
    assert.equal(week(new Date("2026-12-25T17:59:00Z"))[0].date, "2026-12-19");
    assert.equal(week(new Date("2027-01-01T18:00:00Z"))[0].date, "2027-01-02");
  });
  await check("weekly schedule API requires authorization and PATCH", async () => {
    let allowed = false;
    let calls = 0;
    const route = load("src/app/api/dashboard/mcq/v1/route.ts", {
      "@/app/api/lib/mcq-exam-access": {
        authorizeMcqAdmin: async () => allowed ? null : new Response("Forbidden", { status: 403 }),
        mcqJson: (value) => Response.json(value),
        mcqError: (error) => Response.json({ error: error.message }, { status: error.status ?? 500 }),
      },
      "@/lib/dashboard/mcq-exams": rules,
      "@/lib/services/mcq-exams": { saveMcqBatchClassDays: async (id, days) => { calls++; return { id, classDays: days }; } },
    });
    const request = (method, body) => new Request("http://local?classDays=true", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    assert.equal((await route.PATCH(request("PATCH", { id: "b1", classDays: [1] }))).status, 403);
    assert.equal(calls, 0);
    allowed = true;
    assert.equal((await route.POST(request("POST", { id: "b1", classDays: [1] }))).status, 400);
    assert.equal((await route.PATCH(request("PATCH", { classDays: [1] }))).status, 400);
    assert.equal((await route.PATCH(request("PATCH", { id: "b1", classDays: [1] }))).status, 200);
    assert.equal(calls, 1);
  });
  await check("weekly schedule renders all seven days and respects edit permissions", async () => {
    const Schedule = load("src/components/mcq/McqBatchSchedule.tsx", {
      "@/components/ui/checkbox": { Checkbox: ({ onCheckedChange, ...props }) => React.createElement("input", { ...props, type: "checkbox", readOnly: true }) },
      "@/components/ui/global-toast": { toast: {} },
      "@/components/ui/loading-state": loading,
      "@/lib/dashboard/mcq-class-schedule": load("src/lib/dashboard/mcq-class-schedule.ts"),
      "@/redux/features/dashboard/mcq-exams/mcqExamsSlice": { useSaveMcqBatchClassDaysMutation: () => [() => {}, { isLoading: false }] },
      "./mcq-ui": load("src/components/mcq/mcq-ui.tsx"),
    }).default;
    const view = (canUpdate) => renderToStaticMarkup(React.createElement(Schedule, { batch: { id: "a", title: "Batch A", classDays: [1, 6] }, canUpdate }));
    assert.equal((view(true).match(/type="checkbox"/g) ?? []).length, 7);
    assert.equal((view(true).match(/checked=""/g) ?? []).length, 2);
    assert.equal((view(false).match(/<input[^>]*disabled=""/g) ?? []).length, 7);
  });
  await check("batch pictures persist, can be replaced or removed and reject unsafe URLs", async () => {
    const batch = await service.saveMcqBatch({ title: "Picture batch", imageUrl: "https://example.test/image.png" });
    assert.equal(batch.imageUrl, "https://example.test/image.png");
    assert.equal((await service.saveMcqBatch({ title: "Renamed" }, batch.id)).imageUrl, batch.imageUrl);
    assert.equal((await service.saveMcqBatch({ title: "Renamed", imageUrl: "/images/example.png" }, batch.id)).imageUrl, "/images/example.png");
    assert.equal((await service.listMcqBatches(1)).items.find((item) => item.id === batch.id).imageUrl, "/images/example.png");
    assert.equal((await service.saveMcqBatch({ title: "Renamed", imageUrl: null }, batch.id)).imageUrl, null);
    for (const imageUrl of ["javascript:alert(1)", "//example.test/a.png", "http://example.test/a.png", "https://user:pass@example.test/a.png", "x".repeat(2049)])
      await assert.rejects(() => service.saveMcqBatch({ title: "Bad", imageUrl }), { status: 400 });
  });
  await check("batch class times persist, validate and display in either format", async () => {
    const batch = await service.saveMcqBatch({ title: "Time batch", startTime: "00:15", endTime: "13:45", timeFormat: "12" });
    assert.equal(batch.startTime, "00:15");
    assert.equal(batch.endTime, "13:45");
    assert.equal(batch.timeFormat, "12");
    const saved = await service.saveMcqBatch({ title: "Time batch", timeFormat: "24" }, batch.id);
    assert.equal(saved.startTime, "00:15");
    assert.equal(saved.endTime, "13:45");
    assert.equal(saved.timeFormat, "24");
    for (const bad of ["24:00", "12:60", "9:00", "12:00 PM", 23])
      await assert.rejects(() => service.saveMcqBatch({ title: "Bad", startTime: bad }), { status: 400 });
    await assert.rejects(() => service.saveMcqBatch({ title: "Bad", timeFormat: "other" }), { status: 400 });
    const { formatBatchTime, default: Details } = load("src/components/mcq/McqBatchDetails.tsx", {
      "@base-ui/react/dialog": { Dialog: { Root: ({ children }) => children, Trigger: "button", Portal: ({ children }) => children, Backdrop: "div", Popup: "div", Title: "h2", Description: "p", Close: "button" } },
      "@/components/ui/loading-state": loading,
      "./McqBatchSchedule": { default: ({ canUpdate }) => React.createElement("div", null, canUpdate ? "Editable weekdays" : "Read-only weekdays") },
    });
    assert.equal(formatBatchTime("00:15", "12"), "12:15 AM");
    assert.equal(formatBatchTime("12:00", "12"), "12:00 PM");
    assert.equal(formatBatchTime("13:45", "12"), "1:45 PM");
    assert.equal(formatBatchTime("13:45", "24"), "13:45");
    assert.equal(formatBatchTime(null), "Not set");
    const html = renderToStaticMarkup(React.createElement(Details, { batch: { ...saved, courseTitle: "English", courseDescription: "Description" }, canUpdate: false }));
    assert.match(html, /View Time batch/);
    assert.match(html, /English/);
    assert.match(html, /Description/);
    assert.match(html, /00:15/);
    assert.match(html, /13:45/);
    assert.match(html, /Read-only weekdays/);
  });
  await check("batch dates, per-student fee, and participant progress preserve identities and assignments", async () => {
    const one = await service.saveMcqBatch({ title: "Progress A", startDate: "2026-01-01", endDate: "2026-12-31", studentFee: 15000, courseTitle: "English Intensive Care", courseDescription: "ছোট ব্যাচে চর্চা।", courseDuration: "৩ মাস", displayBatchSize: "সর্বোচ্চ ১০ জন" });
    const two = await service.saveMcqBatch({ title: "Progress B" });
    const saved = await service.saveMcqBatch({ title: "Progress A edited" }, one.id);
    assert.equal(saved.studentFee, 15000);
    assert.equal(saved.courseTitle, "English Intensive Care");
    assert.equal(saved.courseDescription, "ছোট ব্যাচে চর্চা।");
    assert.equal(saved.courseDuration, "৩ মাস");
    assert.equal(saved.displayBatchSize, "সর্বোচ্চ ১০ জন");
    const changed = await service.saveMcqBatch({ title: "Progress A edited", courseDescription: " Updated ", displayBatchSize: "" }, one.id);
    assert.equal(changed.courseDescription, "Updated");
    assert.equal(changed.displayBatchSize, null);
    await assert.rejects(() => service.saveMcqBatch({ title: "Bad", courseDuration: "x".repeat(121) }), { status: 400 });
    assert.equal(saved.startDate, "2026-01-01");
    await assert.rejects(() => service.saveMcqBatch({ title: "Bad", endDate: "2025-01-01" }, one.id), { status: 400 });
    await assert.rejects(() => service.saveMcqBatch({ title: "Bad", studentFee: -1 }), { status: 400 });
    const practice = await service.saveMcqExam({ ...input(), batchId: one.id });
    await service.assignMcqExam(practice.id, two.id, "add");
    const monthly = await service.saveMcqExam({ ...input(), kind: "monthly", batchId: one.id, status: "closed" });
    await service.saveMcqExam({ ...input(), kind: "workbook", status: "draft", batchId: one.id });
    const base = { batchId: one.id, mobile: "01711111111", studentName: "First", startedAt: "2026-01-01", submittedAt: "2026-01-02", status: "submitted" };
    const records = [
      { ...base, _id: "progress-1", studentId: "student-a", examId: practice.id },
      { ...base, _id: "progress-2", studentId: "student-a", examId: practice.id },
      { ...base, _id: "progress-3", examId: monthly.id },
      { ...base, _id: "progress-4", studentId: "student-b", studentName: "Second", examId: monthly.id },
      { ...base, _id: "progress-5", studentId: "student-b", studentName: "Second", examId: practice.id, status: "in-progress", submittedAt: null },
      { ...base, _id: "progress-6", batchId: two.id, studentId: "student-a", examId: practice.id },
    ];
    attempts.rows.push(...records);
    try {
      const result = await service.mcqBatchStudents(one.id);
      assert.deepEqual(result.available, { practice: 1, monthly: 0, workbook: 0 });
      assert.deepEqual(result.published, { practice: 1, monthly: 1, workbook: 0 });
      assert.equal(result.students.length, 2);
      assert.deepEqual(result.students.find((s) => s.id === "student-a").completed, { practice: 1, monthly: 1, workbook: 0 });
      assert.deepEqual(result.students.find((s) => s.id === "student-b").completed, { practice: 0, monthly: 1, workbook: 0 });
      const other = await service.mcqBatchStudents(two.id);
      assert.deepEqual(other.available, { practice: 1, monthly: 0, workbook: 0 });
      assert.equal(other.students.length, 1);
    } finally { attempts.rows = attempts.rows.filter((item) => !records.some((row) => row._id === item._id)); }
  });
  await check("student directory paginates and reports every completed attempt for the exact mobile", async () => {
    const exam = await service.saveMcqExam({ ...input(1), kind: "monthly" });
    const result = await finish(exam, "student-report", register("01622222222", "Report Student"));
    const template = clone(attempts.rows.find((row) => row._id === result.id));
    const snapshot = clone(attempts.rows);
    try {
      for (let i = 0; i < 55; i++) attempts.rows.push({ ...clone(template), _id: "extra-" + i });
      for (let i = 0; i < 27; i++)
        attempts.rows.push({
          ...clone(template),
          _id: "student-" + i,
          mobile: "01234567" + String(i).padStart(3, "0"),
          studentName: "Directory " + i,
          status: "in-progress",
          submittedAt: null,
        });
      const directory = await service.listMcqStudents(1, "Directory");
      const next = await service.listMcqStudents(2, "Directory");
      assert.equal(directory.total, 27);
      assert.equal(directory.items.length, 25);
      assert.equal(next.items.length, 2);
      assert.equal(directory.items[0].completedAttempts, 0);
      assert.deepEqual(directory.items[0].batches, []);
      const report = await service.getMcqStudentReport("01622222222");
      assert.equal(report.results.length, 56);
      assert.ok(report.results.every((item) => item.mobile === "01622222222" && item.kind === "monthly"));
      await assert.rejects(() => service.getMcqStudentReport("invalid"), { status: 400 });
      await assert.rejects(() => service.getMcqStudentReport("01699999999"), { status: 404 });
    } finally {
      attempts.rows = snapshot;
    }
  });
  await check("student directory counts distinct completions against each batch's current assessments", async () => {
    const saved = [attempts.rows, batches.rows, exams.rows];
    try {
      batches.rows = ["B", "A"].map((id) => ({ _id: id, id, title: "Batch " + id }));
      exams.rows = [
        { id: "shared", batchIds: ["A", "B"] },
        { id: "legacy", batchId: "A" },
        { id: "test", batchId: "A", kind: "monthly", status: "closed" },
        { id: "book", batchIds: ["A", "B"], kind: "workbook" },
        { id: "draft", batchId: "A", status: "draft" },
        { id: "removed", batchId: "A", deleting: true },
      ].map((exam) => ({ _id: exam.id, ...exam }));
      const mobile = "01710000000";
      const attempt = (batchId, examId) => ({
        _id: randomUUID(),
        mobile,
        studentName: "Student",
        batchId,
        examId,
        startedAt: new Date().toISOString(),
        status: "submitted",
        submittedAt: new Date().toISOString(),
      });
      attempts.rows = [
        attempt("A", "shared"),
        attempt("A", "shared"),
        attempt("A", "test"),
        attempt("B", "book"),
        attempt(null, "legacy"),
        attempt("A", "unassigned"),
        { ...attempt("B", "shared"), status: "in-progress", submittedAt: null },
        { ...attempt("A", "legacy"), mobile: "01710000001" },
        { ...attempt("A", "book"), mobile: "01710000002", status: "in-progress", submittedAt: null },
      ];
      const directory = await service.listMcqStudents(1);
      const student = directory.items.find((item) => item.mobile === mobile);
      assert.equal(directory.total, 3);
      assert.equal(student.completedAttempts, 6);
      assert.deepEqual(
        student.batches.map((batch) => batch.title),
        ["Batch A", "Batch B"],
      );
      assert.deepEqual(student.batches[0].progress, {
        practice: { completed: 1, total: 2 },
        monthly: { completed: 1, total: 1 },
        workbook: { completed: 0, total: 1 },
      });
      assert.deepEqual(student.batches[1].progress, {
        practice: { completed: 0, total: 1 },
        monthly: { completed: 0, total: 0 },
        workbook: { completed: 1, total: 1 },
      });
      const pending = (await service.listMcqStudents(1, "01710000002")).items[0];
      assert.equal(pending.batches.length, 1);
      assert.deepEqual(pending.batches[0].progress.workbook, { completed: 0, total: 1 });
    } finally {
      [attempts.rows, batches.rows, exams.rows] = saved;
    }
  });
  await check("public student batches use participation and preserve batch context for assigned quizzes", async () => {
    const first = await service.saveMcqBatch({ title: "Student Batch A" });
    const second = await service.saveMcqBatch({ title: "Student Batch B" });
    const shared = await service.saveMcqExam({ ...input(1), title: "Shared assessment" });
    const additional = await service.saveMcqExam({ ...input(1), title: "Additional assessment" });
    const privateQuiz = await service.saveMcqExam({ ...input(1), title: "Other batch assessment" });
    await service.assignMcqExam(shared.id, first.id, "add");
    await service.assignMcqExam(shared.id, second.id, "add");
    await service.assignMcqExam(additional.id, first.id, "add");
    await service.assignMcqExam(privateQuiz.id, second.id, "add");
    const options = await service.mcqBatchOptions();
    const firstCode = options.find((item) => item.id === first.id).shortCode;
    await finish(shared, "public-batch-student", register("01987654321", "Batch Student"), firstCode);
    const firstResult = await service.getMcqStudentBatches("01987654321");
    assert.deepEqual(firstResult.map((item) => item.id), [first.id]);
    assert.deepEqual(firstResult[0].quizzes.map((quiz) => quiz.id).sort(), [shared.id, additional.id].sort());
    assert.equal(firstResult[0].quizzes.find((quiz) => quiz.id === shared.id).participation, "completed");
    assert.equal(firstResult[0].quizzes.find((quiz) => quiz.id === additional.id).participation, "not-started");
    assert.ok(firstResult[0].quizzes.every((quiz) => quiz.url.endsWith(`?batch=${firstCode}`)));
    assert.ok(firstResult[0].quizzes.every((quiz) => !Object.hasOwn(quiz, "questions")));
    await service.startMcqExam(additional.slug, "public-batch-progress", register("01987654321", "Batch Student"), firstCode);
    assert.equal((await service.getMcqStudentBatches("01987654321"))[0].quizzes.find((quiz) => quiz.id === additional.id).participation, "in-progress");
    const secondCode = options.find((item) => item.id === second.id).shortCode;
    await finish(shared, "public-batch-student-2", register("01987654321", "Batch Student"), secondCode);
    const both = await service.getMcqStudentBatches("01987654321");
    assert.deepEqual(both.map((item) => item.id), [first.id, second.id]);
    assert.equal(both[1].quizzes.find((quiz) => quiz.id === privateQuiz.id).participation, "not-started");
    assert.ok(both[1].quizzes.some((quiz) => quiz.id === privateQuiz.id && quiz.url.endsWith(`?batch=${secondCode}`)));
    assert.deepEqual(await service.getMcqStudentBatches("01999999999"), []);
    const original = attempts.rows.find((attempt) => attempt.mobile === "01987654321" && attempt.batchId === first.id);
    const third = await service.saveMcqBatch({ title: "Student Batch C" });
    attempts.rows.push({ ...clone(original), _id: "shared-phone-other-student", batchId: third.id, studentId: "999999", studentName: "Another student" });
    try {
      const linked = await service.getLinkedStudentBatches("01987654321", original.studentId);
      assert.deepEqual(linked.map((item) => item.id), [first.id, second.id]);
      assert.deepEqual((await service.getLinkedStudentBatches("01987654321", "999999")).map((item) => item.id), [third.id]);
    } finally { attempts.rows = attempts.rows.filter((attempt) => attempt._id !== "shared-phone-other-student"); }
  });
  await check("student PDF contains every result over multiple pages", async () => {
    const drawn = [];
    let pages = 1;
    let saved = "";
    const context = {
      fillRect() {},
      drawImage() {},
      fillText(value) {
        drawn.push(value);
      },
      measureText(value) {
        return { width: value.length * 10 };
      },
    };
    const previousDocument = global.document;
    global.document = {
      fonts: { ready: Promise.resolve() },
      createElement: () => ({ getContext: () => context, toDataURL: () => "data:image/jpeg;base64,AA==" }),
    };
    class Pdf {
      addPage() {
        pages++;
      }
      addImage() {}
      setProperties() {}
      save(name) {
        saved = name;
      }
    }
    try {
      const reports = load("src/lib/dashboard/mcq-student-report.ts", {
        jspdf: { jsPDF: Pdf },
        "./exam-marksheet": { marksheetLogo: async () => ({ width: 100, height: 40 }) },
        "./mcq-exams": rules,
      });
      const results = Array.from({ length: 55 }, (_, index) => ({
        id: "result-" + index,
        examId: "exam-" + index,
        examTitle: "Assessment " + index,
        studentName: "Report Student",
        mobile: "01622222222",
        attemptNumber: 1,
        startedAt: "2026-11-11T06:00:00.000Z",
        submittedAt: "2026-11-11T07:00:00.000Z",
        score: 1,
        totalMarks: 2,
        totalTimeMs: 12000,
        kind: index % 2 ? "practice" : "monthly",
        questions: [
          {
            id: "question-" + index,
            question: "Question text " + index,
            options: ["First", "Second"],
            correctOptionIndex: 1,
          },
        ],
        answers: [0],
        questionTimesMs: [12000],
      }));
      const report = { mobile: "01622222222", name: "Report Student", results };
      assert.equal(reports.studentReportAverage(report), 50);
      await assert.rejects(() => reports.downloadMcqStudentReport(report, results.slice(1)), /incomplete/);
      await reports.downloadMcqStudentReport(report, results);
      assert.ok(pages > 1);
      assert.ok(results.every((result) => drawn.some((line) => line.includes(result.examTitle))));
      assert.ok(results.every((result) => drawn.includes(result.questions[0].question)));
      assert.ok(drawn.includes("A. First  [Selected answer]"));
      assert.ok(drawn.includes("B. Second  [Correct answer]"));
      assert.ok(!drawn.some((line) => line.includes("result-")));
      assert.equal(saved, "student-report-01622222222.pdf");
    } finally {
      global.document = previousDocument;
    }
  });
  await check("assessment and batch PDFs retain questions, answers, and results across pages", async () => {
    const drawn = [];
    const pageContents = [];
    let previousDrawCount = 0;
    let pages = 1;
    let saved = "";
    const context = {
      fillRect() {},
      drawImage() {},
      fillText(value) {
        drawn.push(value);
      },
      measureText(value) {
        return { width: value.length * 10 };
      },
    };
    const previousDocument = global.document;
    global.document = {
      fonts: { ready: Promise.resolve() },
      createElement: () => ({ getContext: () => context, toDataURL: () => "data:image/jpeg;base64,AA==" }),
    };
    class Pdf {
      addPage() {
        pages++;
      }
      addImage() {
        pageContents.push(drawn.slice(previousDrawCount));
        previousDrawCount = drawn.length;
      }
      save(name) {
        saved = name;
      }
    }
    try {
      const exports = load("src/lib/dashboard/mcq-export.ts", {
        jspdf: { jsPDF: Pdf },
        "./exam-marksheet": { marksheetLogo: async () => ({ width: 100, height: 40 }) },
        "./mcq-exams": rules,
      });
      const date = "2026-11-11T06:00:00.000Z";
      const questions = Array.from({ length: 70 }, (_, index) => ({
        id: `q${index}`,
        question: `Question ${index}`,
        options: [`Right ${index}`, `Wrong ${index}`, "Other"],
        correctOptionIndex: 0,
        marks: 2,
      }));
      const exam = {
        id: "exam",
        title: "Long quiz",
        slug: "long-quiz",
        status: "running",
        kind: "practice",
        maxAttempts: 3,
        createdAt: date,
        updatedAt: date,
        batchId: "batch",
        questions,
      };
      await exports.downloadMcqExamPdf(exam, false);
      assert.ok(pages > 1);
      assert.ok(questions.every((q) => drawn.some((line) => line.includes(q.question))));
      assert.equal(saved, "Long quiz-questions.pdf");
      assert.ok(drawn.includes("PRACTICE QUIZ"));
      assert.ok(drawn.includes("Question paper: Long quiz"));
      assert.ok(drawn.some((line) => line.startsWith("Date: ")));
      assert.ok(drawn.some((line) => line.startsWith("Name: ")));
      assert.ok(drawn.some((line) => line.startsWith("Mobile: ")));
      assert.ok(drawn.includes("Marks per question: 2"));
      assert.ok(drawn.includes("Total questions: 70    |    Total marks: 140"));
      assert.ok(!drawn.some((line) => /Assessment ID|Created:|Updated:|Assigned batch|\(2 marks\)/.test(line)));
      drawn.length = 0;
      await exports.downloadMcqExamPdf({ ...exam, questions: questions.slice(0, 25) }, false);
      assert.ok(drawn.includes("Total questions: 25    |    Total marks: 50"));
      drawn.length = 0;
      await exports.downloadMcqExamPdf({ ...exam, questions: Array.from({ length: 100 }, () => questions[0]) }, false);
      assert.ok(drawn.includes("Total questions: 100    |    Total marks: 200"));
      drawn.length = 0;
      await exports.downloadMcqExamPdf({ ...exam, questions: [{ ...questions[0], marks: 3 }, questions[1]] }, false);
      assert.ok(drawn.includes("Marks per question: Varies"));
      assert.ok(drawn.includes("Total questions: 2    |    Total marks: 5"));
      drawn.length = 0;
      pages = 1;
      await exports.downloadMcqExamPdf(exam, true);
      assert.ok(pages > 1);
      assert.ok(drawn.includes("PRACTICE QUIZ"));
      assert.ok(drawn.includes("Answer key: Long quiz"));
      assert.ok(drawn.some((line) => line.startsWith("Date: ")));
      assert.ok(!drawn.some((line) => line.startsWith("Name: ")));
      assert.ok(!drawn.some((line) => line.startsWith("Mobile: ")));
      assert.ok(drawn.includes("Marks per question: 2"));
      assert.ok(drawn.includes("Total questions: 70    |    Total marks: 140"));
      assert.ok(questions.every((q) => drawn.some((line) => line.includes(q.question))));
      assert.ok(questions.every((q) => drawn.some((line) => line.includes(q.options[0]))));
      assert.ok(
        !drawn.some((line) => /Assessment ID|Created:|Updated:|Assigned batch|\(2 marks\)|Wrong \d+/.test(line)),
      );
      assert.equal(saved, "Long quiz-answers.pdf");
      for (const answers of [false, true]) {
        drawn.length = 0;
        await exports.downloadMcqExamPdf(exam, answers);
        const practice = drawn.slice();
        for (const [kind, heading] of [["monthly", "MONTHLY TEST"], ["workbook", "WORD BOOK"]]) {
          drawn.length = 0;
          await exports.downloadMcqExamPdf({ ...exam, kind }, answers);
          assert.deepEqual(drawn, practice.map((line) => (line === "PRACTICE QUIZ" ? heading : line)));
        }
      }
      drawn.length = 0;
      await exports.downloadMcqExamPdf(
        { ...exam, questions: [{ ...questions[0], correctOptionIndex: 1, marks: 3 }, questions[1]] },
        true,
      );
      assert.ok(drawn.includes("Answer: B. Wrong 0"));
      assert.ok(drawn.includes("Marks per question: Varies"));
      assert.ok(drawn.includes("Total questions: 2    |    Total marks: 5"));
      drawn.length = 0;
      const results = Array.from({ length: 55 }, (_, index) => ({
        id: `r${index}`,
        examId: exam.id,
        examTitle: exam.title,
        studentName: `Student ${index}`,
        mobile: `01700000${index}`,
        attemptNumber: 1,
        startedAt: date,
        submittedAt: date,
        score: 2,
        totalMarks: 2,
        totalTimeMs: 1000,
        questions: [questions[0]],
        answers: [0],
        questionTimesMs: [1000],
      }));
      results[1].mobile = results[0].mobile;
      results[1].attemptNumber = 2;
      pageContents.length = 0;
      previousDrawCount = 0;
      await exports.downloadMcqBatchPdf(
        { id: "batch", title: "Batch", createdAt: date, updatedAt: date, students: 55, completedAttempts: 55 },
        [exam],
        results,
      );
      assert.ok(results.every((result) => drawn.some((line) => line.includes(result.studentName))));
      assert.ok(pageContents[0].includes("Batch report"));
      assert.ok(!pageContents[0].includes("SUMMARY"));
      assert.ok(pageContents[1].includes("SUMMARY"));
      assert.ok(pageContents[1].includes("Students submitted: 54    |    Completed submissions: 55"));
      const summaryStart = drawn.indexOf("Student submissions and scores");
      const questionsStart = drawn.indexOf("Assigned assessments and questions");
      const answersStart = drawn.indexOf("Answers to assigned assessments");
      const reviewsStart = drawn.indexOf("Completed results and answer reviews");
      assert.ok(summaryStart < questionsStart && questionsStart < answersStart && answersStart < reviewsStart);
      assert.ok(
        results.every((result) =>
          drawn.slice(summaryStart, questionsStart).some((line) => line.includes(result.studentName)),
        ),
      );
      assert.ok(
        drawn
          .slice(summaryStart, questionsStart)
          .some((line) => line.includes("Attempt 2") && line.includes("Score: 2 / 2")),
      );
      assert.equal(saved, "Batch-batch-report.pdf");
    } finally {
      global.document = previousDocument;
    }
  });
  await check("name sorting spans pages for batches, assessments, students, and results", async () => {
    const saved = [exams.rows, batches.rows, attempts.rows];
    try {
      const date = "2026-11-11T06:00:00.000Z";
      batches.rows = [];
      exams.rows = [];
      attempts.rows = [];
      for (let index = 55; index >= 1; index--) {
        const batch = await service.saveMcqBatch({ title: `${index % 2 ? "group" : "Group"} ${index}` });
        const exam = await service.saveMcqExam({
          ...input(1),
          title: `${index % 2 ? "quiz" : "Quiz"} ${index}`,
          batchId: batch.id,
        });
        attempts.rows.push({
          _id: `result-${index}`,
          examId: exam.id,
          examTitle: exam.title,
          studentName: `${index % 2 ? "student" : "Student"} ${index}`,
          mobile: `017${String(index).padStart(8, "0")}`,
          status: "submitted",
          startedAt: date,
          submittedAt: date,
          attemptNumber: 1,
          score: 2,
          totalTimeMs: 1000,
          questions: exam.questions,
          answers: [0],
          questionTimesMs: [1000],
        });
      }
      const batchPage = await service.listMcqBatches(2, "name-asc");
      assert.equal(batchPage.items[0].title.toLowerCase(), "group 26");
      assert.equal((await service.listMcqBatches(1, "name-desc")).items[0].title.toLowerCase(), "group 55");
      assert.equal(
        (await service.listMcqExams(2, undefined, "practice", "name-asc")).items[0].title.toLowerCase(),
        "quiz 26",
      );
      assert.equal(
        (await service.listMcqExams(1, undefined, "practice", "name-desc")).items[0].title.toLowerCase(),
        "quiz 55",
      );
      assert.equal((await service.listMcqStudents(2, undefined, "name-asc")).items[0].name.toLowerCase(), "student 26");
      assert.equal(
        (await service.listMcqStudents(1, undefined, "name-desc")).items[0].name.toLowerCase(),
        "student 55",
      );
      assert.equal(
        (await service.mcqExamResults(undefined, 2, { sort: "name-asc" })).items[0].studentName.toLowerCase(),
        "student 51",
      );
      assert.equal(
        (await service.mcqExamResults(undefined, 1, { sort: "name-desc" })).items[0].studentName.toLowerCase(),
        "student 55",
      );
    } finally {
      [exams.rows, batches.rows, attempts.rows] = saved;
    }
  });
  await check("a batch can contain more than one page of practice quizzes", async () => {
    const batch = await service.saveMcqBatch({ title: "Many quizzes" });
    try {
      for (let index = 0; index < 53; index++)
        await service.saveMcqExam({ ...input(1), title: `Quiz ${index}`, batchId: batch.id });
      const pages = await Promise.all([1, 2, 3].map((page) => service.listMcqExams(page, batch.id)));
      assert.deepEqual(
        pages.map((page) => page.items.length),
        [25, 25, 3],
      );
      assert.ok(pages.every((page) => page.total === 53));
      assert.equal(new Set(pages.flatMap((page) => page.items.map((item) => item.id))).size, 53);
    } finally {
      exams.rows = exams.rows.filter((exam) => exam.batchId !== batch.id);
      batches.rows = batches.rows.filter((item) => item.id !== batch.id);
    }
  });
  await check(
    "batch status keeps old exams open, permits empty drafts, and prevents empty running batches",
    async () => {
      assert.equal(rules.mcqExamStatus(), "running");
      assert.equal(rules.validateMcqExam({ ...input(0), status: "draft" }).questions.length, 0);
      for (const status of ["running", "closed", "invalid"])
        assert.throws(() => rules.validateMcqExam({ ...input(0), status }), { status: 400 });
      const draft = await service.saveMcqExam({ ...input(0), status: "draft" });
      assert.equal((await service.publicMcqExam(draft.slug, "draft-guest")).status, "draft");
      await assert.rejects(() => service.startMcqExam(draft.slug, "draft-guest", register()), { status: 403 });
      assert.equal(accounts.rows.filter((account) => account.examId === draft.id).length, 0);
    },
  );
  await check("closing a batch blocks new attempts while existing attempts and results remain available", async () => {
    const exam = await service.saveMcqExam(input());
    const registration = register();
    const started = await service.startMcqExam(exam.slug, "closed-batch", registration);
    await service.saveMcqExam({ ...input(), status: "closed" }, exam.id);
    assert.equal((await service.getMcqExam(exam.id)).slug, exam.slug);
    assert.equal((await service.publicMcqExam(exam.slug, "closed-batch")).status, "closed");
    assert.equal((await service.startMcqExam(exam.slug, "closed-batch", registration)).attempt.id, started.attempt.id);
    await assert.rejects(() => service.startMcqExam(exam.slug, "new-closed", register("01812345678")), { status: 403 });
    let state = started;
    while (state.status === "in-progress") {
      state = await service.answerMcqQuestion(exam.slug, "closed-batch", {
        attemptId: state.attempt.id,
        questionIndex: state.attempt.questionIndex,
        answer: state.attempt.questionIndex % 2,
      });
    }
    assert.equal((await service.mcqExamResult(exam.id, state.result.id)).score, 4);
    await service.saveMcqExam(input(), exam.id);
    assert.equal((await service.getMcqExam(exam.id)).status, "closed");
    await service.saveMcqExam({ ...input(), status: "running" }, exam.id);
    assert.equal((await service.startMcqExam(exam.slug, "reopened", register("01812345678"))).status, "in-progress");
  });
  await check("a batch closed during registration releases the reserved attempt", async () => {
    const exam = await service.saveMcqExam(input());
    const original = accounts.findOneAndUpdate;
    accounts.findOneAndUpdate = async (...args) => {
      const result = await original(...args);
      if (result?.examId === exam.id && args[0].used) exams.rows.find((row) => row.id === exam.id).status = "closed";
      return result;
    };
    try {
      await assert.rejects(() => service.startMcqExam(exam.slug, "closing-race", register()), { status: 403 });
      const account = accounts.rows.find((row) => row.examId === exam.id);
      assert.equal(account.used, 0);
      assert.equal(account.activeAttemptId, null);
      assert.ok(!attempts.rows.some((row) => row.examId === exam.id));
    } finally {
      accounts.findOneAndUpdate = original;
    }
  });
  await check("all-batch result filters use literal search and Bangladesh calendar dates", async () => {
    const originalNow = now;
    const first = await service.saveMcqExam(input(1));
    const second = await service.saveMcqExam(input(1));
    now = Date.parse("2026-11-11T17:59:00.000Z");
    const before = await finish(first, "filter-before", register("01912345678", "Boundary.* First"));
    now = Date.parse("2026-11-11T18:00:00.000Z");
    const after = await finish(second, "filter-after", register("01912345678", "Boundary.* Second"));
    const all = await service.mcqExamResults(undefined, 1, { q: "Boundary.*" });
    assert.equal(all.total, 2);
    assert.equal(all.participants, 1);
    assert.deepEqual(new Set(all.items.map((item) => item.id)), new Set([before.id, after.id]));
    const day = await service.mcqExamResults(undefined, 1, { q: "Boundary.*", from: "2026-11-12", to: "2026-11-12" });
    assert.deepEqual(
      day.items.map((item) => item.id),
      [after.id],
    );
    assert.equal((await service.mcqExamResults(first.id, 1, { q: "01912345678" })).total, 1);
    await assert.rejects(() => service.mcqExamResults(undefined, 1, { from: "2026-02-30" }), { status: 400 });
    await assert.rejects(() => service.mcqExamResults(undefined, 1, { from: "2026-11-13", to: "2026-11-12" }), {
      status: 400,
    });
    now = originalNow;
  });
  await check(
    "weighted marks are saved, exposed without answer keys, and graded from the immutable attempt",
    async () => {
      const value = input();
      value.questions[0].marks = 2.5;
      value.questions[1].marks = 3;
      const exam = await service.saveMcqExam(value);
      assert.deepEqual(
        (await service.getMcqExam(exam.id)).questions.map((question) => question.marks),
        [2.5, 3],
      );
      assert.equal((await service.publicMcqExam(exam.slug, "weights")).totalMarks, 5.5);
      const active = await service.startMcqExam(exam.slug, "weights", register());
      assert.equal(active.attempt.question.marks, 2.5);
      assert.equal(active.attempt.totalMarks, 5.5);
      assert.ok(!JSON.stringify(active).includes("correctOptionIndex"));
      const changed = input();
      changed.questions[0].marks = 9;
      changed.questions[1].marks = 10;
      await service.saveMcqExam(changed, exam.id);
      const next = await service.answerMcqQuestion(exam.slug, "weights", {
        attemptId: active.attempt.id,
        questionIndex: 0,
        answer: 0,
        marks: 99,
        score: 999,
      });
      assert.equal(next.attempt.question.marks, 3);
      const completed = await service.answerMcqQuestion(exam.slug, "weights", {
        attemptId: active.attempt.id,
        questionIndex: 1,
        answer: 0,
      });
      assert.equal(completed.result.score, 2.5);
      assert.equal(completed.result.totalMarks, 5.5);
      assert.deepEqual(
        completed.result.questions.map((question) => question.marks),
        [2.5, 3],
      );
      assert.equal((await service.mcqExamResults(exam.id, 1)).items[0].score, 2.5);
      assert.equal((await service.listMcqExams(1)).items.find((item) => item.id === exam.id).totalMarks, 19);
    },
  );
  await check("decimal mark totals and scores avoid floating point accumulation", async () => {
    const value = input();
    value.questions[0].marks = 0.1;
    value.questions[1].marks = 0.2;
    const exam = await service.saveMcqExam(value);
    const completed = await finish(exam, "decimal-marks");
    assert.equal(completed.score, 0.3);
    assert.equal(completed.totalMarks, 0.3);
  });
  await check(
    "older exams adopt the new default while old attempts retain their original one-mark scores",
    async () => {
      const exam = await service.saveMcqExam(input());
      const saved = exams.rows.find((row) => row.id === exam.id);
      saved.questions.forEach((question) => delete question.marks);
      assert.deepEqual(
        (await service.getMcqExam(exam.id)).questions.map((question) => question.marks),
        [2, 2],
      );
      assert.equal((await service.publicMcqExam(exam.slug, "legacy")).totalMarks, 4);
      const active = await service.startMcqExam(exam.slug, "legacy", register());
      const attempt = attempts.rows.find((row) => row._id === active.attempt.id);
      attempt.questions.forEach((question) => delete question.marks);
      await service.answerMcqQuestion(exam.slug, "legacy", {
        attemptId: active.attempt.id,
        questionIndex: 0,
        answer: 0,
      });
      const completed = await service.answerMcqQuestion(exam.slug, "legacy", {
        attemptId: active.attempt.id,
        questionIndex: 1,
        answer: 1,
      });
      assert.equal(completed.result.score, 2);
      assert.equal(completed.result.totalMarks, 2);
      assert.equal((await service.mcqExamResult(exam.id, active.attempt.id)).totalMarks, 2);
      assert.equal((await finish(exam, "new-default")).score, 4);
    },
  );
  await check("the question editor shows editable marks and the correct examination total", async () => {
    const editor = load("src/components/mcq/McqExamEditor.tsx", {
      "@/components/confirm-delete-provider": { useConfirmDelete: () => async () => false },
      "@/components/ui/global-toast": { toast: {} },
      "@/components/ui/loading-state": loading,
      "@/lib/dashboard/mcq-exams": rules,
      "@/redux/features/dashboard/mcq-exams/mcqExamsSlice": {
        useSaveMcqExamMutation: () => [() => {}, { isLoading: false }],
        useGetMcqBatchOptionsQuery: () => ({ currentData: [] }),
      },
      "./mcq-ui": load("src/components/mcq/mcq-ui.tsx"),
    }).default;
    const createHtml = renderToStaticMarkup(React.createElement(editor, { onClose: () => {} }));
    assert.match(createHtml, /value="draft" selected=""/);
    assert.ok(createHtml.includes("New question"));
    assert.ok(createHtml.includes("Add existing questions"));
    const value = input();
    value.questions[0].marks = 2.5;
    value.questions[1].marks = 4;
    const editHtml = renderToStaticMarkup(React.createElement(editor, { exam: value, onClose: () => {} }));
    assert.match(editHtml, /aria-label="Marks for question 1"[^>]*value="2.5"/);
    assert.ok(editHtml.includes("6.5"));
  });
  await check(
    "exam validation accepts 25, 30, and 50 questions, 3/4 options, and defaults to three attempts",
    async () => {
      for (const count of [25, 30, 50]) assert.equal(rules.validateMcqExam(input(count)).questions.length, count);
      assert.equal(rules.validateMcqExam(input()).maxAttempts, 3);
      for (const value of [input(0), input(201), input(2, 0), input(2, 1.5), input(2, 101)])
        assert.throws(() => rules.validateMcqExam(value));
      const value = input();
      value.questions[0].options = ["a", "b"];
      assert.throws(() => rules.validateMcqExam(value));
      value.questions[0].options = ["a", "a", "b"];
      assert.throws(() => rules.validateMcqExam(value));
      value.questions[0].options = ["a", "b", "c"];
      value.questions[0].correctOptionIndex = 3;
      assert.throws(() => rules.validateMcqExam(value));
      assert.equal(rules.normalizeMcqMobile("+880 1712-345678"), "01712345678");
      assert.equal(rules.normalizeMcqMobile("০০৮৮০১৭১২৩৪৫৬৭৮"), "01712345678");
      assert.equal(rules.normalizeMcqMobile("017ABC12345678"), null);
    },
  );
  await check("public links load all questions without answer keys", async () => {
    const exam = await service.saveMcqExam(input());
    assert.notEqual(exam.slug, (await service.saveMcqExam(input())).slug);
    const info = await service.publicMcqExam(exam.slug, "guest");
    assert.equal(info.state, null);
    assert.equal(info.questions.length, 2);
    assert.ok(!JSON.stringify(info).includes("correctOptionIndex"));
    const state = await service.startMcqExam(exam.slug, "guest", register());
    assert.equal(state.attempt.questionIndex, 0);
    assert.equal(state.attempt.question.options.length, 4);
    assert.ok(!JSON.stringify(state).includes("correctOptionIndex"));
    assert.equal(state.attempt.questions.length, 2);
    await assert.rejects(() => service.startMcqExam("missing", "guest", register()), { status: 404 });
  });
  await check("bulk submission validates, grades and retries safely", async () => {
    const exam = await service.saveMcqExam(input());
    const state = await service.startMcqExam(exam.slug, "bulk", register());
    const body = { attemptId: state.attempt.id, answers: [0, 1], questionTimesMs: [1000, 2000] };
    await assert.rejects(() => service.submitMcqExam(exam.slug, "other", body), { status: 404 });
    await assert.rejects(() => service.submitMcqExam(exam.slug, "bulk", { ...body, answers: [0, 9] }), { status: 400 });
    const result = await service.submitMcqExam(exam.slug, "bulk", body);
    assert.equal(result.status, "submitted");
    assert.deepEqual(result.result.answers, body.answers);
    assert.deepEqual(result.result.questionTimesMs, body.questionTimesMs);
    assert.equal(result.result.timingUnverified, true);
    assert.equal((await service.submitMcqExam(exam.slug, "bulk", body)).result.id, result.result.id);
    await assert.rejects(() => service.submitMcqExam(exam.slug, "bulk", { ...body, answers: [1, 1] }), { status: 409 });
  });
  await check("recovery code transfers a saved attempt without exposing its secret", async () => {
    const exam = await service.saveMcqExam(input());
    const other = await service.saveMcqExam(input());
    const recoveryKey = "91e86bb51edb4f899cb203b587443abc";
    const registration = { ...register(), recoveryKey };
    const state = await service.startMcqExam(exam.slug, "original", registration);
    const code = `${registration.attemptId}.${recoveryKey}`;
    assert.ok(!JSON.stringify(state).includes(recoveryKey));
    assert.notEqual(attempts.rows.find((row) => row._id === registration.attemptId).recoveryHash, recoveryKey);
    now += 1200;
    const next = await service.answerMcqQuestion(exam.slug, "original", {
      attemptId: state.attempt.id,
      questionIndex: 0,
      answer: 0,
    });
    await assert.rejects(() => service.recoverMcqAttempt(exam.slug, "new-session", { code: "invalid" }), {
      status: 400,
    });
    await assert.rejects(
      () =>
        service.recoverMcqAttempt(exam.slug, "new-session", { code: `${registration.attemptId}.${"0".repeat(32)}` }),
      { status: 404 },
    );
    await assert.rejects(() => service.recoverMcqAttempt(other.slug, "new-session", { code }), { status: 404 });
    const recovered = await service.recoverMcqAttempt(exam.slug, "new-session", { code });
    assert.equal(recovered.attempt.id, next.attempt.id);
    assert.equal(recovered.attempt.questionIndex, 1);
    assert.deepEqual(recovered.attempt.savedAnswers, [0]);
    assert.ok(!JSON.stringify(recovered).includes("recoveryHash"));
    await assert.rejects(
      () =>
        service.answerMcqQuestion(exam.slug, "original", { attemptId: state.attempt.id, questionIndex: 1, answer: 0 }),
      { status: 404 },
    );
    now += 800;
    const completed = await service.answerMcqQuestion(exam.slug, "new-session", {
      attemptId: state.attempt.id,
      questionIndex: 1,
      answer: 0,
    });
    assert.equal(completed.status, "submitted");
    assert.deepEqual(completed.result.questionTimesMs, [1200, 800]);
    assert.equal((await service.recoverMcqAttempt(exam.slug, "another-session", { code })).status, "submitted");
  });
  await check("public API routes bulk submissions and rate-limits recovery", async () => {
    const limits = [];
    let recoveryCalls = 0;
    const route = load("src/app/api/mcq/[slug]/route.ts", {
      "next/server": {},
      "@/app/api/lib/api-rate-limit": {
        rateLimitDistributed: async (_request, scope) => {
          limits.push(scope);
          return scope === "public-mcq-recover" ? { status: 429 } : null;
        },
      },
      "@/app/api/lib/mcq-exam-access": {
        mcqJson: (data, status = 200) => ({ data, status }),
        mcqError: (error) => {
          throw error;
        },
      },
      "@/app/api/lib/request-security": { validateCookieApiWrite: () => null },
      "@/lib/services/mcq-exams": {
        recoverMcqAttempt: async () => {
          recoveryCalls++;
        },
        submitMcqExam: async (_slug, _token, body) => ({ status: "submitted", answers: body.answers }),
      },
    });
    const request = (body) => ({
      cookies: { get: () => ({ value: "a".repeat(64) }) },
      json: async () => body,
      nextUrl: new URL("https://example.com/api/mcq/test"),
    });
    const context = { params: Promise.resolve({ slug: "a".repeat(32) }) };
    const submitted = await route.POST(request({ action: "submit", answers: [0, 0] }), context);
    assert.equal(submitted.status, 200);
    assert.deepEqual(submitted.data.answers, [0, 0]);
    const limited = await route.POST(request({ action: "recover", code: "invalid" }), context);
    assert.equal(limited.status, 429);
    assert.equal(recoveryCalls, 0);
    assert.ok(limits.includes("public-mcq-recover"));
  });
  await check("restored earlier answers are saved sequentially and their timing is flagged", async () => {
    const exam = await service.saveMcqExam(input());
    const state = await service.startMcqExam(exam.slug, "restore", register());
    const attemptId = state.attempt.id;
    now += 1500;
    const next = await service.answerMcqQuestion(exam.slug, "restore", {
      attemptId,
      questionIndex: 0,
      answer: 0,
      legacyRecovery: true,
      questionTimeMs: 99,
    });
    assert.equal(next.attempt.questionIndex, 1);
    assert.deepEqual(next.attempt.savedAnswers, [0]);
    now += 500;
    const result = await service.answerMcqQuestion(exam.slug, "restore", { attemptId, questionIndex: 1, answer: 1 });
    assert.equal(result.result.timingUnverified, true);
    assert.deepEqual(result.result.questionTimesMs, [1500, 500]);
    assert.equal((await service.mcqExamResult(exam.id, attemptId)).timingUnverified, true);
  });
  await check("registration retries and refresh resume one attempt; other guests cannot access it", async () => {
    const exam = await service.saveMcqExam(input());
    const body = register();
    const first = await service.startMcqExam(exam.slug, "guest", body);
    assert.deepEqual(await service.startMcqExam(exam.slug, "guest", body), first);
    assert.equal((await service.publicMcqExam(exam.slug, "guest")).state.attempt.id, first.attempt.id);
    assert.equal((await service.publicMcqExam(exam.slug, "other")).state, null);
    await assert.rejects(() => service.startMcqExam(exam.slug, "other", register()), { status: 409 });
    await assert.rejects(
      () => service.answerMcqQuestion(exam.slug, "other", { attemptId: first.attempt.id, questionIndex: 0, answer: 0 }),
      { status: 404 },
    );
    assert.equal(accounts.rows.find((row) => row.examId === exam.id).used, 1);
  });
  await check(
    "only sequential valid answers advance; duplicate submissions are idempotent and server timing is exact",
    async () => {
      const exam = await service.saveMcqExam(input());
      const token = "timing";
      const state = await service.startMcqExam(exam.slug, token, register());
      const base = { attemptId: state.attempt.id };
      await assert.rejects(
        () => service.answerMcqQuestion(exam.slug, token, { ...base, questionIndex: 1, answer: 0 }),
        { status: 409 },
      );
      for (const answer of [-1, 4, null, 1.5])
        await assert.rejects(() => service.answerMcqQuestion(exam.slug, token, { ...base, questionIndex: 0, answer }), {
          status: 400,
        });
      now += 1250;
      const next = await service.answerMcqQuestion(exam.slug, token, {
        ...base,
        questionIndex: 0,
        answer: 0,
        score: 999,
        questionTimeMs: 1,
      });
      assert.equal(next.attempt.questionIndex, 1);
      assert.equal(next.attempt.question.options.length, 3);
      assert.deepEqual(
        await service.answerMcqQuestion(exam.slug, token, { ...base, questionIndex: 0, answer: 0 }),
        next,
      );
      await assert.rejects(
        () => service.answerMcqQuestion(exam.slug, token, { ...base, questionIndex: 0, answer: 2 }),
        { status: 409 },
      );
      now += 2750;
      const completed = await service.answerMcqQuestion(exam.slug, token, {
        ...base,
        questionIndex: 1,
        answer: 0,
        score: 999,
        elapsedSeconds: 0,
      });
      assert.equal(completed.status, "submitted");
      assert.equal(completed.result.score, 2);
      assert.equal(completed.result.totalMarks, 4);
      assert.equal(completed.result.totalTimeMs, 4000);
      const detail = await service.mcqExamResult(exam.id, base.attemptId);
      assert.deepEqual(detail.questionTimesMs, [1250, 2750]);
      assert.equal(
        detail.questionTimesMs.reduce((a, b) => a + b, 0),
        detail.totalTimeMs,
      );
      assert.equal(completed.result.questions[0].correctOptionIndex, 0);
      assert.deepEqual(completed.result.answers, [0, 0]);
      assert.deepEqual(completed.result.questionTimesMs, [1250, 2750]);
      assert.ok(!JSON.stringify(completed).includes("tokenHash"));
      assert.ok(!JSON.stringify(detail).includes("tokenHash"));
      now += 9999;
      assert.deepEqual(
        await service.answerMcqQuestion(exam.slug, token, { ...base, questionIndex: 1, answer: 0 }),
        completed,
      );
      assert.deepEqual((await service.publicMcqExam(exam.slug, token)).state, completed);
    },
  );
  await check(
    "edits keep the public link stable and preserve in-progress and historical question snapshots",
    async () => {
      const exam = await service.saveMcqExam(input());
      const state = await service.startMcqExam(exam.slug, "snapshot", register());
      const changed = input(3);
      changed.title = "Changed exam";
      changed.questions[0].correctOptionIndex = 2;
      const edited = await service.saveMcqExam(changed, exam.id);
      assert.equal(edited.slug, exam.slug);
      await service.answerMcqQuestion(exam.slug, "snapshot", {
        attemptId: state.attempt.id,
        questionIndex: 0,
        answer: 0,
      });
      const result = await service.answerMcqQuestion(exam.slug, "snapshot", {
        attemptId: state.attempt.id,
        questionIndex: 1,
        answer: 1,
      });
      assert.equal(result.result.score, 4);
      assert.equal(result.result.totalMarks, 4);
      assert.equal(result.result.examTitle, "MCQ practice");
      const detail = await service.mcqExamResult(exam.id, state.attempt.id);
      assert.equal(detail.questions[0].correctOptionIndex, 0);
    },
  );
  await check(
    "three attempts exhaust a normalized mobile number across browsers and stay separate per examination",
    async () => {
      const exam = await service.saveMcqExam(input(1));
      for (let i = 0; i < 3; i++) {
        const result = await finish(exam, `browser-${i}`, register(i % 2 ? "+8801712345678" : "01712345678"));
        assert.equal(result.attemptNumber, i + 1);
      }
      await assert.rejects(() => service.startMcqExam(exam.slug, "another", register()), { status: 403 });
      const other = await service.saveMcqExam(input(1));
      assert.equal((await finish(other, "another")).attemptNumber, 1);
      assert.equal((await finish(exam, "different-student", register("01812345678"))).attemptNumber, 1);
      await service.saveMcqExam(input(1, 4), exam.id);
      assert.equal((await finish(exam, "extra")).attemptNumber, 4);
    },
  );
  await check("concurrent starts and answers cannot exceed quotas or double-count marks", async () => {
    const exam = await service.saveMcqExam(input(1, 1));
    const starts = await Promise.allSettled([
      service.startMcqExam(exam.slug, "race-a", register()),
      service.startMcqExam(exam.slug, "race-b", register()),
    ]);
    assert.equal(starts.filter((item) => item.status === "fulfilled").length, 1);
    const active = attempts.rows.find((row) => row.examId === exam.id);
    const value = { attemptId: active._id, questionIndex: 0, answer: 0 };
    const results = await Promise.all([
      service.answerMcqQuestion(exam.slug, active.tokenHash, value),
      service.answerMcqQuestion(exam.slug, active.tokenHash, value),
    ]);
    assert.equal(results[0].result.score, 2);
    assert.deepEqual(results[0], results[1]);
    assert.equal(accounts.rows.find((row) => row.examId === exam.id).used, 1);
  });
  await check("failed inserts roll back credits and stale reservations recover", async () => {
    const exam = await service.saveMcqExam(input(1, 1));
    attempts.failInsert = true;
    await assert.rejects(() => service.startMcqExam(exam.slug, "recover", register()));
    attempts.failInsert = false;
    const account = accounts.rows.find((row) => row.examId === exam.id);
    assert.equal(account.used, 0);
    assert.equal(account.activeAttemptId, null);
    account.used = 1;
    account.activeAttemptId = randomUUID();
    account.reservationAt = new Date(now - 120001).toISOString();
    assert.equal((await finish(exam, "recover")).attemptNumber, 1);
  });
  await check(
    "admin summaries count unique students, separate exams, paginate results, and keep zero-participant exams",
    async () => {
      const exam = await service.saveMcqExam(input(1, 100));
      await finish(exam, "summary-a");
      await finish(exam, "summary-b");
      await finish(exam, "summary-c", register("01812345678"));
      const overview = await service.listMcqExams(1);
      const item = overview.items.find((row) => row.id === exam.id);
      assert.equal(item.participants, 2);
      assert.equal(item.completedAttempts, 3);
      assert.ok(!("questions" in item));
      const results = await service.mcqExamResults(exam.id, 1);
      assert.equal(results.total, 3);
      assert.equal(results.participants, 2);
      assert.equal(results.items.length, 3);
      assert.equal((await service.mcqExamResults(exam.id, 2)).items.length, 0);
      const empty = await service.saveMcqExam(input(1));
      assert.equal((await service.listMcqExams(1)).items.find((row) => row.id === empty.id).participants, 0);
      await assert.rejects(() => service.mcqExamResult(empty.id, results.items[0].id), { status: 404 });
    },
  );
  await check("admin APIs reject anonymous/unauthorized requests before accessing data", async () => {
    for (const status of [401, 403]) {
      const routes = load("src/app/api/dashboard/mcq/v1/route.ts", {
        "@/app/api/lib/mcq-exam-access": {
          authorizeMcqAdmin: async () => Response.json({ error: "Denied" }, { status }),
        },
        "@/lib/dashboard/mcq-exams": rules,
        "@/lib/services/mcq-exams": {},
      });
      for (const method of ["GET", "POST", "PATCH", "DELETE"])
        assert.equal((await routes[method](new Request("http://local", { method }))).status, status);
      for (const method of ["GET", "PATCH"])
        assert.equal((await routes[method](new Request("http://local?contacts=true", { method }))).status, status);
    }
  });
  await check(
    "deleting an exam removes its registrations, active attempts, results, and public link, preserving other exams",
    async () => {
      const exam = await service.saveMcqExam(input());
      const other = await service.saveMcqExam(input());
      const completed = await finish(exam, "delete-completed");
      await service.startMcqExam(exam.slug, "delete-active", register("01812345678"));
      const kept = await finish(other, "delete-keep");
      const removed = await service.deleteMcqExam(exam.id);
      assert.equal(removed.deletedAttempts, 2);
      assert.equal(removed.deletedStudents, 2);
      assert.ok(!exams.rows.some((row) => row.id === exam.id));
      assert.ok(!accounts.rows.some((row) => row.examId === exam.id));
      assert.ok(!attempts.rows.some((row) => row.examId === exam.id));
      await assert.rejects(() => service.publicMcqExam(exam.slug, "delete-completed"), { status: 404 });
      await assert.rejects(() => service.mcqExamResult(exam.id, completed.id), { status: 404 });
      await assert.rejects(() => service.startMcqExam(exam.slug, "delete-new", register()), { status: 404 });
      assert.equal((await service.mcqExamResult(other.id, kept.id)).id, kept.id);
    },
  );
  await check("interrupted deletion blocks new participation and can be retried safely", async () => {
    const exam = await service.saveMcqExam(input());
    await finish(exam, "delete-retry");
    attempts.failDelete = true;
    await assert.rejects(() => service.deleteMcqExam(exam.id));
    attempts.failDelete = false;
    assert.equal(exams.rows.find((row) => row.id === exam.id).deleting, true);
    await assert.rejects(() => service.startMcqExam(exam.slug, "delete-retry", register()), { status: 404 });
    await assert.rejects(() => service.saveMcqExam(input(), exam.id), { status: 404 });
    assert.ok((await service.listMcqExams(1)).items.some((row) => row.id === exam.id));
    assert.equal((await service.deleteMcqExam(exam.id)).ok, true);
    assert.ok(!attempts.rows.some((row) => row.examId === exam.id));
  });
  await check("a registration racing with deletion cannot recreate orphaned student data", async () => {
    for (const phase of ["account", "attempt"]) {
      const exam = await service.saveMcqExam(input());
      const target = phase === "account" ? accounts : attempts;
      const method = phase === "account" ? "updateOne" : "insertOne";
      const original = target[method];
      let deleted = false;
      target[method] = async (...args) => {
        if (!deleted) {
          deleted = true;
          await service.deleteMcqExam(exam.id);
        }
        return original(...args);
      };
      try {
        await assert.rejects(() => service.startMcqExam(exam.slug, "delete-race", register()), { status: 404 });
      } finally {
        target[method] = original;
      }
      assert.ok(!accounts.rows.some((row) => row.examId === exam.id));
      assert.ok(!attempts.rows.some((row) => row.examId === exam.id));
    }
  });
  function loadQuizHome(permissions) {
    const grid = load("src/components/dashboard-ui/DashboardSectionGrid.tsx", {
      "next/link": { default: (props) => React.createElement("a", props) },
    });
    return load("src/app/dashboard/assessment/page.tsx", {
      "@/components/dashboard-ui/DashboardSectionGrid": grid,
      "@/components/ui/loading-state": loading,
      "@/lib/dashboard/use-dashboard-permissions": {
        useDashboardPermissions: (path) => {
          assert.equal(path, "/dashboard/assessment");
          return permissions;
        },
      },
    }).default;
  }
  await check("Quiz shows dashboard cards with direct links and respects read access", async () => {
    const Page = loadQuizHome({ can: (action) => action === "read" });
    const html = renderToStaticMarkup(React.createElement(Page));
    const links = [...html.matchAll(/<a [^>]+>.*?<\/a>/g)].map(([link]) => link);
    const expected = [
      ["Summary", "summary"],
      ["Batch", "batch"],
      ["Request", "request"],
      ["Practice Quiz", "practice-quiz"],
      ["Monthly Test", "monthly-test"],
      ["Word Book", "word-book"],
      ["Result", "result"],
      ["Students", "students"],
      ["Settings", "settings"],
    ];
    assert.equal(links.length, expected.length);
    expected.forEach(([name, path], index) => {
      assert.ok(links[index].includes('href="/dashboard/assessment/' + path + '"'), path);
      assert.ok(links[index].includes(">" + name + "</span>"), name);
      assert.ok(links[index].includes("<svg"));
      assert.ok(fs.existsSync("src/app/dashboard/assessment/" + path + "/page.tsx"));
    });
    assert.ok(html.includes(expected.length + " sections"));
    assert.match(html, /<h1[^>]*>Quiz<\/h1>/);
    assert.doesNotMatch(html, /role="tablist"|<table|Open the new Practice Quiz pages/);
    assert.equal(social.pageCard("/dashboard/assessment/word-book"), "workbook");
    const Denied = loadQuizHome({ can: () => false });
    const restricted = renderToStaticMarkup(React.createElement(Denied));
    assert.doesNotMatch(restricted, /<a /);
    assert.match(restricted, /Read permission for Quiz/);
  });
  await check("standalone pages omit the shared menu and retain their own content and actions", async () => {
    let canCreate = true;
    const empty = { default: () => null };
    const subpage = load("src/components/mcq/McqSubpage.tsx", {
      "next/navigation": { useRouter: () => ({}), useSearchParams: () => new URLSearchParams("batch=b&quiz=q") },
      "@/components/mcq/mcq-ui": load("src/components/mcq/mcq-ui.tsx"),
      "@/components/ui/loading-state": loading,
      "@/components/mcq/McqBatchDialog": empty,
      "@/components/mcq/McqExamEditor": empty,
      "@/components/mcq/McqPdfImportDialog": empty,
      "@/components/mcq/McqDashboardSummary": { default: ({ manage, canCreate, onNewBatch }) => manage ? React.createElement("div", null, "Batch content", canCreate && React.createElement("button", { onClick: onNewBatch }, "New batch")) : "Summary content" },
      "@/components/mcq/McqLibrary": { default: ({ kind }) => "Library " + kind },
      "@/components/mcq/McqStudents": { default: () => "Students content" },
      "@/components/mcq/McqStudentSettings": { default: () => "Student settings" },
      "@/components/mcq/McqRequests": { default: () => "Requests content" },
      "@/lib/dashboard/permissions": { dashboardCan: () => false },
      "@/components/mcq/McqResults": { default: ({ initialBatch, initialQuiz }) => [initialBatch, initialQuiz].join("/") },
      "@/lib/dashboard/use-dashboard-permissions": {
        useDashboardPermissions: () => ({ can: (action) => action !== "create" || canCreate }),
      },
      "@/redux/features/dashboard/mcq-exams/mcqExamsSlice": { useGetMcqExamQuery: () => ({}) },
    });
    for (const [path, content, action] of [
      ["summary", "Summary content"],
      ["batch", "Batch content", "New batch"],
      ["request", "Requests content"],
      ["practice-quiz", "Library practice", "New practice quiz"],
      ["monthly-test", "Library monthly", "New monthly test"],
      ["word-book", "Library workbook", "New Word Book"],
      ["result", "b/q"],
      ["students", "Students content"],
      ["settings", "Student settings"],
    ]) {
      const Page = load("src/app/dashboard/assessment/" + path + "/page.tsx", {
        "@/components/mcq/McqSubpage": subpage,
        "@/components/ui/loading-state": loading,
      }).default;
      canCreate = true;
      const html = renderToStaticMarkup(React.createElement(Page));
      assert.doesNotMatch(html, /Back to original Practice Quiz page|<nav\b|<h1\b|role="tablist"/);
      assert.ok(html.includes(content), path);
      if (action) {
        assert.ok(html.includes(action), path);
        canCreate = false;
        assert.ok(!renderToStaticMarkup(React.createElement(Page)).includes(action), path);
      }
    }
  });
  await check("tabs show one shared overlay for missing data and stay usable during cached refreshes", async () => {
    const pending = { isFetching: true, isLoading: true };
    let cached = false;
    const query = (currentData) => cached ? { isFetching: true, currentData } : pending;
    const list = () => query({ items: [], total: 0 });
    const options = () => query([]);
    const mutation = () => [null, {}];
    const imports = {
      "@/components/confirm-delete-provider": { useConfirmDelete: () => null },
      "@/components/ui/global-toast": {},
      "@/components/ui/loading-state": load("src/components/ui/loading-state.tsx", { "next/image": { default: () => null } }),
      "@/lib/dashboard/mcq-short-link": {},
      "@/lib/dashboard/mcq-student-report": {},
      "@/redux/features/dashboard/mcq-exams/mcqExamsSlice": {
        useGetMcqBatchesQuery: list,
        useGetMcqQuizOptionsQuery: options,
        useGetMcqBatchOptionsQuery: options,
        useGetMcqSummaryQuery: () => query({}),
        useGetMcqExamsQuery: list,
        useGetMcqStudentsQuery: list,
        useGetMcqStudentContactsQuery: list,
        useGetMcqResultsQuery: list,
        useGetMcqStudentReportQuery: () => ({}),
        useGetMcqResultQuery: () => ({}),
        useAssignMcqExamMutation: mutation,
        useDeleteMcqExamMutation: mutation,
        useDeleteMcqResultMutation: mutation,
      },
      "./mcq-ui": load("src/components/mcq/mcq-ui.tsx"),
      "./McqNameSort": { default: () => null },
      "./McqTableColumns": load("src/components/mcq/McqTableColumns.tsx"),
      "./McqAssessmentPicker": {},
      "./McqBatchStudents": {},
      "./McqBatchClasses": {},
      "./McqBatchDetails": {},
      "./CourseDetails": {},
      "./McqEnrollmentRequests": {},
      "./McqDownload": {},
      "./McqMoveDialog": {},
      "./McqResultView": {},
    };
    for (const [component, props] of [
      ["McqDashboardSummary", [{ manage: false }, { manage: true }]],
      ["McqLibrary", rules.MCQ_KINDS.map((kind) => ({ kind }))],
      ["McqStudents", [{}]],
      ["McqStudentSettings", [{}]],
      ["McqResults", [{ initialBatch: "" }]],
    ]) {
      const Tab = load(`src/components/mcq/${component}.tsx`, imports).default;
      for (const values of props) {
        const render = () => renderToStaticMarkup(React.createElement(Tab, values));
        cached = false;
        const html = render();
        assert.equal((html.match(/role="status"/g) ?? []).length, 1, component);
        assert.match(html, /fixed inset-0/, component);
        cached = true;
        assert.doesNotMatch(render(), /role="status"/, component);
      }
    }
  });
  await check("the results tab displays the selected batch, filters, and permission-aware actions", async () => {
    const batch = await service.saveMcqBatch({ title: "Result Batch" });
    const exam = await service.saveMcqExam({ ...input(), batchId: batch.id });
    const result = await finish(exam, "results-view");
    let query;
    const Results = load("src/components/mcq/McqResults.tsx", {
      "./McqTableColumns": load("src/components/mcq/McqTableColumns.tsx"),
      "./McqNameSort": load("src/components/mcq/McqNameSort.tsx"),
      "@/components/confirm-delete-provider": { useConfirmDelete: () => async () => false },
      "@/components/ui/global-toast": { toast: {} },
      "@/components/ui/loading-state": loading,
      "@/lib/dashboard/mcq-exams": rules,
      "@/redux/features/dashboard/mcq-exams/mcqExamsSlice": {
        useDeleteMcqResultMutation: () => [() => {}, { isLoading: false }],
        useGetMcqBatchOptionsQuery: () => ({ currentData: [{ id: batch.id, title: batch.title }] }),
        useGetMcqQuizOptionsQuery: () => ({ currentData: [{ id: exam.id, title: exam.title, batchId: batch.id }] }),
        useGetMcqResultsQuery: (filters) => {
          query = filters;
          return { currentData: { items: [result], total: 1, participants: 1 } };
        },
        useGetMcqResultQuery: (_params, options) => {
          assert.equal(options.skip, true);
          return {};
        },
      },
      "./McqResultView": { default: () => null },
      "./mcq-ui": load("src/components/mcq/mcq-ui.tsx"),
    }).default;
    const html = renderToStaticMarkup(React.createElement(Results, { initialBatch: batch.id, canDelete: true }));
    assert.equal(query.batchId, batch.id);
    assert.ok(html.includes(`value="${batch.id}" selected="">${batch.title}`));
    assert.ok(html.includes(`value="${exam.id}">${exam.title}`));
    assert.ok(html.includes("Student or mobile"));
    assert.ok(html.includes("Completed (BD)"));
    assert.match(html, /<thead[^>]*><tr><th[^>]*>SL<\/th>/);
    assert.match(html, /<th scope="row"[^>]*>1<\/th>/);
    assert.ok(html.includes("Move Mobile left"));
    assert.ok(html.includes(`View result for ${result.studentName}`));
    assert.ok(html.includes(`Delete result for ${result.studentName}`));
    const restricted = renderToStaticMarkup(React.createElement(Results, { initialBatch: batch.id, canDelete: false }));
    assert.ok(!restricted.includes("Delete result for"));
  });
  await check("each batch card shows participants and assessment sections", async () => {
    const shortLinks = load("src/lib/dashboard/mcq-short-link.ts");
    const quiz = {
      id: "quiz",
      title: "Practice one",
      slug: "00112233445566778899aabbccddeeff",
      shortCode: "00A",
      shareAlias: "pq-c-10",
      batchIds: ["group"],
      kind: "practice",
    };
    const monthly = {
      id: "monthly",
      title: "Monthly one",
      slug: "ffeeddccbbaa99887766554433221100",
      shortCode: "00B",
      shareAlias: "mt-1",
      batchIds: ["group"],
      kind: "monthly",
    };
    const workbook = {
      id: "workbook",
      title: "Word Book one",
      slug: "1234567890abcdef1234567890abcdef",
      shortCode: "00C",
      batchLinkNumbers: { group: 1 },
      batchIds: ["group"],
      kind: "workbook",
    };
    const batch = {
      id: "group",
      title: "Batch One",
      shortCode: "001",
      quizCount: 2,
      questionCount: 3,
      students: 2,
      completedAttempts: 4,
    };
    const Summary = load("src/components/mcq/McqDashboardSummary.tsx", {
        "@/components/confirm-delete-provider": { useConfirmDelete: () => async () => false },
      "./McqAssessmentPicker": { default: () => null },
      "./McqBatchStudents": { default: () => null },
      "./McqBatchClasses": { default: () => null },
      "./McqBatchDetails": { default: () => React.createElement("button", { "aria-label": "View Batch One" }, "View") },
      "./CourseDetails": { default: () => "View Details" },
      "./McqEnrollmentRequests": { default: () => null },
      "./McqDownload": { McqBatchDownload: () => null },
      "./McqNameSort": load("src/components/mcq/McqNameSort.tsx"),
      "@/lib/dashboard/mcq-short-link": shortLinks,
      "@/components/ui/global-toast": { toast: {} },
      "@/components/ui/loading-state": loading,
      "@/lib/dashboard/mcq-exams": rules,
      "@/redux/features/dashboard/mcq-exams/mcqExamsSlice": {
        useGetMcqBatchesQuery: () => ({ currentData: { items: [batch], total: 1, unassigned: 0 } }),
        useGetMcqBatchOptionsQuery: () => ({ currentData: [batch] }),
        useGetMcqQuizOptionsQuery: () => ({ currentData: [quiz, monthly, workbook] }),
        useAssignMcqExamMutation: () => [() => {}, { isLoading: false }],
        useGetMcqSummaryQuery: () => ({ currentData: { latestResult: null, topBatches: [] } }),
      },
      "./mcq-ui": load("src/components/mcq/mcq-ui.tsx"),
      "./McqQuizList": { default: () => null },
    }).default;
    const html = renderToStaticMarkup(
      React.createElement(Summary, {
        manage: true,
        canCreate: true,
        canDelete: true,
        canUpdate: true,
        onEdit: () => {},
        onNewQuiz: () => {},
        onEditBatch: () => {},
        onResults: () => {},
      }),
    );
    assert.ok(html.includes("Batch One"));
    assert.ok(html.includes("New batch"));
    assert.ok(html.includes("View students"));
    assert.ok(html.includes("View Batch One"));
    assert.ok(html.includes("Practice quizzes"));
    assert.ok(html.includes("Monthly tests"));
    assert.ok(html.includes("Word Book"));
    assert.equal((html.match(/Choose an assessment/g) ?? []).length, 3);
    assert.equal((html.match(/aria-haspopup="dialog"/g) ?? []).length, 4);
    assert.match(html, /> Filter<\/button>/);
    assert.ok(!html.includes('<option value="">Choose an assessment'));
    assert.ok(html.includes('href="/q/B1/WQ1"'));
    assert.ok(html.includes("Create Word Book"));
    assert.ok(html.includes('href="/q/B1/PQ10"'));
    assert.ok(html.includes('href="/q/B1/MT11"'));
    assert.ok(html.includes("Copy share link for Practice one"));
    assert.ok(html.includes("Copy share link for Monthly one"));
    const summary = renderToStaticMarkup(
      React.createElement(Summary, {
        manage: false,
        canCreate: true,
        canUpdate: true,
        onEditBatch: () => {},
        onNewQuiz: () => {},
        onResults: () => {},
      }),
    );
    assert.ok(summary.includes("Practice quiz links"));
    assert.ok(summary.includes("Monthly test links"));
    assert.ok(summary.includes("Word Book links"));
    assert.ok(summary.includes("Word Book attendance"));
    assert.ok(summary.includes('href="/p/WQ12"'));
    assert.ok(summary.includes('href="/q/B1/WQ1"'));
    assert.ok(summary.includes('href="/p/PQ10"'));
    assert.ok(summary.includes('href="/p/MT11"'));
    assert.ok(summary.includes('href="/q/B1/PQ10"'));
    assert.ok(summary.includes('href="/q/B1/MT11"'));
    assert.equal((summary.match(/Copy share link for Practice one/g) ?? []).length, 2);
    assert.equal((summary.match(/Copy share link for Monthly one/g) ?? []).length, 2);
    assert.ok(!summary.includes("Choose an assessment"));
  });
  await check("compact assessment links redirect to the original public slug", async () => {
    const shortLinks = load("src/lib/dashboard/mcq-short-link.ts");
    const routes = load("src/app/q/[code]/route.ts", {
      "@/lib/dashboard/mcq-short-link": shortLinks,
      "@/lib/services/mcq-exams": service,
      "@/app/api/lib/api-rate-limit": { rateLimitDistributed: async () => null },
    });
    const batch = await service.saveMcqBatch({ title: "Share links" });
    const exam = await service.saveMcqExam({ ...input(), batchId: batch.id });
    const option = (await service.mcqQuizOptions()).find((item) => item.id === exam.id);
    assert.equal(option.slug, exam.slug);
    const code = shortLinks.mcqShortCode(exam.slug);
    assert.equal(code.length, 22);
    assert.equal(shortLinks.mcqSlugFromShortCode(code), exam.slug);
    const response = await routes.GET(new Request(`https://example.com/q/${code}`), {
      params: Promise.resolve({ code }),
    });
    assert.equal(response.status, 307);
    assert.equal(response.headers.get("location"), `https://example.com/mcq/${exam.slug}`);
    const invalid = await routes.GET(new Request("https://example.com/q/bad"), {
      params: Promise.resolve({ code: "bad" }),
    });
    assert.equal(invalid.status, 404);
    assert.equal(shortLinks.mcqSlugFromShortCode(`${code.slice(0, -1)}!`), null);
    const firstPage = await service.listMcqBatches(1);
    const allPages = await Promise.all(
      Array.from({ length: Math.ceil(firstPage.total / 25) }, (_, index) => service.listMcqBatches(index + 1)),
    );
    const batchWithCode = allPages.flatMap((page) => page.items).find((item) => item.id === batch.id);
    const shortPath = shortLinks.mcqSharePath(exam.slug, option.shortCode, batchWithCode.shortCode);
    assert.equal(shortPath, `/q/B${parseInt(batchWithCode.shortCode, 36)}/PQ${parseInt(option.shortCode, 36)}`);
    assert.equal(await service.mcqSlugFromSixCharacterCode(`000${option.shortCode}`), exam.slug);
    assert.equal(await service.mcqSlugFromSixCharacterCode(`ZZZ${option.shortCode}`), null);
    await service.assignMcqExam(exam.id, batch.id, "remove");
    assert.equal(await service.mcqSlugFromSixCharacterCode(`${batchWithCode.shortCode}${option.shortCode}`), null);
    assert.equal(await service.mcqSlugFromSixCharacterCode(`000${option.shortCode}`), exam.slug);
  });
  await check("readable links resolve, stay stable, and never reuse a deleted exam's alias", async () => {
    const links = load("src/lib/dashboard/mcq-short-link.ts");
    const imports = {
      "@/lib/dashboard/mcq-short-link": links,
      "@/lib/services/mcq-exams": service,
      "@/app/api/lib/api-rate-limit": { rateLimitDistributed: async () => null },
    };
    const qRoute = load("src/app/q/[code]/route.ts", imports);
    const mRoute = load("src/app/m/[code]/route.ts", imports);
    const practice = await service.saveMcqExam({ ...input(), title: "Practice Quiz Class Ten" });
    const monthly = await service.saveMcqExam({ ...input(), title: "Monthly Test One", kind: "monthly" });
    const [first, second] = await Promise.all([service.mcqQuizOptions(), service.mcqQuizOptions()]);
    const p = first.find((item) => item.id === practice.id);
    const m = first.find((item) => item.id === monthly.id);
    assert.equal(p.shareAlias, "pq-c-10");
    assert.equal(m.shareAlias, "mt-1");
    assert.equal(second.find((item) => item.id === practice.id).shareAlias, p.shareAlias);
    assert.equal(links.mcqSharePath(p.slug, p.shortCode, undefined, p.shareAlias), `/p/PQ${parseInt(p.shortCode, 36)}`);
    assert.equal(links.mcqSharePath(m.slug, m.shortCode, undefined, m.shareAlias), `/p/MT${parseInt(m.shortCode, 36)}`);
    const practiceResponse = await qRoute.GET(new Request("https://example.com/q/pq-c-10"), {
      params: Promise.resolve({ code: p.shareAlias }),
    });
    const monthlyResponse = await mRoute.GET(new Request("https://example.com/m/mt-1"), {
      params: Promise.resolve({ code: m.shareAlias }),
    });
    assert.equal(practiceResponse.headers.get("location"), `https://example.com/mcq/${practice.slug}`);
    assert.equal(monthlyResponse.headers.get("location"), `https://example.com/mcq/${monthly.slug}`);
    await service.saveMcqExam({ ...input(), title: "Renamed quiz" }, practice.id);
    const listed = await service.listMcqExams(1, undefined, "practice");
    assert.equal(listed.items.find((item) => item.id === practice.id).shareAlias, "pq-c-10");
    const duplicate = await service.saveMcqExam({ ...input(), title: "Practice Quiz Class 10" });
    assert.equal((await service.mcqQuizOptions()).find((item) => item.id === duplicate.id).shareAlias, "pq-c-10-2");
    await service.deleteMcqExam(practice.id);
    assert.equal(await service.mcqSlugFromShareAlias("pq-c-10"), null);
    const replacement = await service.saveMcqExam({ ...input(), title: "Practice Quiz Class 10" });
    assert.equal((await service.mcqQuizOptions()).find((item) => item.id === replacement.id).shareAlias, "pq-c-10-3");
  });
  await check("short codes remain unique and stable across batches, concurrent reads, and deletion", async () => {
    const first = await service.saveMcqBatch({ title: "Code A" });
    const second = await service.saveMcqBatch({ title: "Code B" });
    const exam = await service.saveMcqExam({ ...input(), batchId: first.id });
    await service.assignMcqExam(exam.id, second.id, "add");
    const [optionsA, optionsB] = await Promise.all([service.mcqQuizOptions(), service.mcqQuizOptions()]);
    const quizCode = optionsA.find((item) => item.id === exam.id).shortCode;
    assert.equal(optionsB.find((item) => item.id === exam.id).shortCode, quizCode);
    const firstPage = await service.listMcqBatches(1);
    const allBatches = (
      await Promise.all(
        Array.from({ length: Math.ceil(firstPage.total / 25) }, (_, index) => service.listMcqBatches(index + 1)),
      )
    ).flatMap((page) => page.items);
    const firstCode = allBatches.find((item) => item.id === first.id).shortCode;
    const secondCode = allBatches.find((item) => item.id === second.id).shortCode;
    assert.notEqual(firstCode, secondCode);
    assert.equal(await service.mcqSlugFromSixCharacterCode(firstCode + quizCode), exam.slug);
    assert.equal(await service.mcqSlugFromSixCharacterCode(secondCode + quizCode), exam.slug);
    await service.deleteMcqExam(exam.id);
    assert.equal(await service.mcqSlugFromSixCharacterCode(firstCode + quizCode), null);
    const replacement = await service.saveMcqExam(input());
    const replacementCode = (await service.mcqQuizOptions()).find((item) => item.id === replacement.id).shortCode;
    assert.notEqual(replacementCode, quizCode);
  });
  await check("the page uses the shared loading state while permissions are loading", async () => {
    const Page = loadQuizHome({ isSessionPending: true, can: () => false });
    const html = renderToStaticMarkup(React.createElement(Page));
    assert.ok(html.includes('role="status"'));
    assert.ok(!html.includes("Read permission"));
  });
  await check("the delete endpoint validates its exam ID and returns cascade cleanup results", async () => {
    let removedId = null;
    const routes = load("src/app/api/dashboard/mcq/v1/route.ts", {
      "@/app/api/lib/mcq-exam-access": {
        authorizeMcqAdmin: async () => null,
        mcqJson: (value, status = 200) => Response.json(value, { status }),
        mcqError: (error) => Response.json({ error: error.message }, { status: error.status ?? 500 }),
      },
      "@/lib/dashboard/mcq-exams": rules,
      "@/lib/services/mcq-exams": {
        deleteMcqExam: async (id) => {
          removedId = id;
          return { ok: true, deletedAttempts: 2, deletedStudents: 1 };
        },
      },
    });
    assert.equal((await routes.DELETE(new Request("http://local", { method: "DELETE" }))).status, 400);
    assert.equal(removedId, null);
    const response = await routes.DELETE(new Request("http://local?id=exam-to-delete", { method: "DELETE" }));
    assert.equal(removedId, "exam-to-delete");
    assert.deepEqual(await response.json(), { ok: true, deletedAttempts: 2, deletedStudents: 1 });
  });
  await check(
    "dashboard GET routes pass batch, question-bank, and result filters to the protected services",
    async () => {
      const calls = [];
      const routes = load("src/app/api/dashboard/mcq/v1/route.ts", {
        "@/app/api/lib/mcq-exam-access": {
          authorizeMcqAdmin: async () => null,
          mcqJson: (value, status = 200) => Response.json(value, { status }),
          mcqError: (error) => Response.json({ error: error.message }, { status: error.status ?? 500 }),
          mcqPage: (value) => Number(value || 1),
        },
        "@/lib/dashboard/mcq-exams": rules,
        "@/lib/services/mcq-exams": {
          mcqDashboardSummary: async () => {
            calls.push(["summary"]);
            return {};
          },
          mcqBatchOptions: async () => {
            calls.push(["options"]);
            return [];
          },
          mcqQuestionBank: async (filters) => {
            calls.push(["bank", filters]);
            return {};
          },
          mcqExamResults: async (...args) => {
            calls.push(["results", ...args]);
            return {};
          },
          listMcqBatches: async (...args) => {
            calls.push(["batches", ...args]);
            return {};
          },
          listMcqExams: async (...args) => {
            calls.push(["exams", ...args]);
            return {};
          },
          listMcqStudents: async (...args) => {
            calls.push(["students", ...args]);
            return {};
          },
        },
      });
      for (const query of [
        "summary=true",
        "options=true",
        "bank=true&id=batch-a&excludeId=batch-b&status=running&q=math&page=2",
        "results=true&q=student&from=2026-11-01&to=2026-11-30&page=3&sort=name-desc",
        "batches=true&page=2&sort=name-asc",
        "kind=monthly&page=2&sort=name-desc",
        "students=true&q=ali&page=2&sort=name-asc",
      ])
        assert.equal((await routes.GET(new Request(`http://local?${query}`))).status, 200);
      assert.deepEqual(calls, [
        ["summary"],
        ["options"],
        ["bank", { id: "batch-a", excludeId: "batch-b", status: "running", q: "math", page: 2 }],
        [
          "results",
          undefined,
          3,
          { q: "student", from: "2026-11-01", to: "2026-11-30", batchId: undefined, sort: "name-desc" },
        ],
        ["batches", 2, "name-asc"],
        ["exams", 2, undefined, "monthly", "name-desc"],
        ["students", 2, "ali", "name-asc"],
      ]);
      assert.equal((await routes.GET(new Request("http://local?batches=true&sort=invalid"))).status, 400);
    },
  );
  await check("batch creation and quiz assignment use the protected API routes", async () => {
    const calls = [];
    const routes = load("src/app/api/dashboard/mcq/v1/route.ts", {
      "@/app/api/lib/mcq-exam-access": {
        authorizeMcqAdmin: async () => null,
        mcqJson: (value, status = 200) => Response.json(value, { status }),
        mcqError: (error) => Response.json({ error: error.message }, { status: error.status ?? 500 }),
      },
      "@/lib/dashboard/mcq-exams": rules,
      "@/lib/services/mcq-exams": {
        saveMcqBatch: async (body, id) => {
          calls.push(["batch", body, id]);
          return { ok: true };
        },
        assignMcqExam: async (id, batchId) => {
          calls.push(["assign", id, batchId]);
          return { ok: true };
        },
      },
    });
    const request = (query, method, body) =>
      new Request(`http://local?${query}`, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
    assert.equal((await routes.POST(request("batches=true", "POST", { title: "Batch One" }))).status, 201);
    assert.equal((await routes.PATCH(request("batches=true", "PATCH", { id: "b1", title: "New name" }))).status, 200);
    assert.equal((await routes.PATCH(request("assignment=true", "PATCH", { id: "q1", batchId: "b1" }))).status, 200);
    assert.equal((await routes.PATCH(request("assignment=true", "PATCH", { id: "q1" }))).status, 400);
    assert.deepEqual(calls, [
      ["batch", { title: "Batch One" }, undefined],
      ["batch", { id: "b1", title: "New name" }, "b1"],
      ["assign", "q1", "b1"],
    ]);
  });
  await check(
    "deleting one student result preserves the exam and other results and updates summary counts",
    async () => {
      const exam = await service.saveMcqExam(input(1));
      const otherExam = await service.saveMcqExam(input(1));
      const removed = await finish(exam, "result-delete");
      const kept = await finish(exam, "result-keep", register("01812345678"));
      const other = await finish(otherExam, "other-result");
      assert.deepEqual(await service.deleteMcqExamResult(exam.id, removed.id), { ok: true });
      assert.ok(!attempts.rows.some((row) => row._id === removed.id));
      assert.equal((await service.getMcqExam(exam.id)).id, exam.id);
      assert.equal((await service.mcqExamResult(exam.id, kept.id)).id, kept.id);
      assert.equal((await service.mcqExamResult(otherExam.id, other.id)).id, other.id);
      assert.equal((await service.publicMcqExam(exam.slug, "result-delete")).state, null);
      await assert.rejects(() => service.mcqExamResult(exam.id, removed.id), { status: 404 });
      const results = await service.mcqExamResults(exam.id, 1);
      assert.equal(results.total, 1);
      assert.equal(results.participants, 1);
      const summary = (await service.listMcqExams(1)).items.find((item) => item.id === exam.id);
      assert.equal(summary.completedAttempts, 1);
      assert.equal(summary.participants, 1);
    },
  );
  await check(
    "deleting results preserves attempt limits and clears only the deleted completed attempt's slot",
    async () => {
      const exam = await service.saveMcqExam(input(1, 2));
      const first = await finish(exam, "deleted-first");
      const account = accounts.rows.find((row) => row.examId === exam.id);
      assert.equal(account.activeAttemptId, first.id);
      await service.deleteMcqExamResult(exam.id, first.id);
      assert.equal(account.used, 1);
      assert.equal(account.activeAttemptId, null);
      assert.equal(account.reservationAt, null);
      now += 120001;
      const second = await finish(exam, "deleted-second");
      assert.equal(second.attemptNumber, 2);
      await service.deleteMcqExamResult(exam.id, second.id);
      assert.equal(account.used, 2);
      await assert.rejects(() => service.startMcqExam(exam.slug, "no-refund", register()), { status: 403 });
    },
  );
  await check(
    "result deletion rejects wrong exams and active attempts and preserves a newer active session",
    async () => {
      const exam = await service.saveMcqExam(input(1));
      const other = await service.saveMcqExam(input(1));
      const completed = await finish(exam, "old-completed");
      const active = await service.startMcqExam(exam.slug, "new-active", register());
      await assert.rejects(() => service.deleteMcqExamResult(other.id, completed.id), { status: 404 });
      await assert.rejects(() => service.deleteMcqExamResult(exam.id, active.attempt.id), { status: 404 });
      await service.deleteMcqExamResult(exam.id, completed.id);
      const account = accounts.rows.find((row) => row.examId === exam.id);
      assert.equal(account.activeAttemptId, active.attempt.id);
      assert.equal(account.used, 2);
      assert.equal((await service.publicMcqExam(exam.slug, "new-active")).state.attempt.id, active.attempt.id);
      await assert.rejects(() => service.deleteMcqExamResult(exam.id, completed.id), { status: 404 });
    },
  );
  await check("result delete API rejects invalid IDs without falling back to deleting the exam", async () => {
    let examDeleted = false;
    const deletedResults = [];
    const routes = load("src/app/api/dashboard/mcq/v1/route.ts", {
      "@/app/api/lib/mcq-exam-access": {
        authorizeMcqAdmin: async () => null,
        mcqJson: (value, status = 200) => Response.json(value, { status }),
        mcqError: (error) => Response.json({ error: error.message }, { status: error.status ?? 500 }),
      },
      "@/lib/dashboard/mcq-exams": rules,
      "@/lib/services/mcq-exams": {
        deleteMcqExam: async () => {
          examDeleted = true;
          return { ok: true };
        },
        deleteMcqExamResult: async (...ids) => {
          deletedResults.push(ids);
          return { ok: true };
        },
      },
    });
    for (const query of [
      "id=exam&attemptId=",
      "id=exam&attemptId=%20",
      `id=exam&attemptId=${"a".repeat(129)}`,
      "attemptId=attempt",
    ]) {
      assert.equal((await routes.DELETE(new Request(`http://local?${query}`, { method: "DELETE" }))).status, 400);
    }
    assert.equal(examDeleted, false);
    assert.equal(deletedResults.length, 0);
    const response = await routes.DELETE(new Request("http://local?id=exam&attemptId=attempt", { method: "DELETE" }));
    assert.deepEqual(await response.json(), { ok: true });
    assert.deepEqual(deletedResults, [["exam", "attempt"]]);
    assert.equal(examDeleted, false);
  });
  await check("standalone and batch links isolate attempts, limits, results and historical attribution", async () => {
    const one = await service.saveMcqBatch({ title: "Isolation Batch One" });
    const two = await service.saveMcqBatch({ title: "Isolation Batch Two" });
    const other = await service.saveMcqBatch({ title: "Not assigned" });
    const exam = await service.saveMcqExam({ ...input(1, 1), title: "Isolation Quiz" });
    await service.assignMcqExam(exam.id, one.id, "add");
    await service.assignMcqExam(exam.id, two.id, "add");
    const options = await service.mcqBatchOptions();
    const code = (batch) => options.find((item) => item.id === batch.id).shortCode;
    const quiz = (await service.mcqQuizOptions()).find((item) => item.id === exam.id);
    const links = load("src/lib/dashboard/mcq-short-link.ts");
    const paths = [
      links.mcqSharePath(exam.slug, quiz.shortCode, undefined, quiz.shareAlias),
      links.mcqSharePath(exam.slug, quiz.shortCode, code(one), quiz.shareAlias),
      links.mcqSharePath(exam.slug, quiz.shortCode, code(two), quiz.shareAlias),
    ];
    assert.equal(new Set(paths).size, 3);
    assert.match(paths[0], /^\/p\/PQ[0-9]+$/);
    assert.match(paths[1], /^\/q\/B[0-9]+\/PQ[0-9]+$/);
    assert.equal((await service.publicMcqExam(exam.slug, "same-token", code(one))).batchTitle, one.title);
    assert.equal((await service.publicMcqExam(exam.slug, "same-token")).batchTitle, null);
    await assert.rejects(() => service.publicMcqExam(exam.slug, "same-token", code(other)), { status: 404 });
    const mobile = "01999990001";
    const standalone = await finish(exam, "same-token", register(mobile));
    const inOne = await finish(exam, "same-token", register(mobile), code(one));
    const inTwo = await finish(exam, "same-token", register(mobile), code(two));
    assert.equal(inOne.attemptNumber, 1);
    assert.equal(inTwo.attemptNumber, 1);
    assert.equal((await service.publicMcqExam(exam.slug, "same-token")).state.result.id, standalone.id);
    assert.equal((await service.publicMcqExam(exam.slug, "same-token", code(one))).state.result.id, inOne.id);
    assert.equal((await service.publicMcqExam(exam.slug, "same-token", code(two))).state.result.id, inTwo.id);
    await assert.rejects(() => service.startMcqExam(exam.slug, "same-token", register(mobile), code(one)), {
      status: 403,
    });
    assert.deepEqual(
      (await service.mcqExamResults(exam.id, 1, { batchId: one.id })).items.map((x) => x.id),
      [inOne.id],
    );
    assert.deepEqual(
      (await service.mcqExamResults(exam.id, 1, { batchId: two.id })).items.map((x) => x.id),
      [inTwo.id],
    );
    assert.deepEqual(
      (await service.mcqExamResults(exam.id, 1, { batchId: rules.UNASSIGNED_MCQ_BATCH })).items.map((x) => x.id),
      [standalone.id],
    );
    delete attempts.rows.find((x) => x._id === standalone.id).batchId;
    delete attempts.rows.find((x) => x._id === standalone.id).batchTitle;
    assert.equal((await service.mcqExamResult(exam.id, standalone.id)).batchTitle, "Batch not recorded");
    await service.assignMcqExam(exam.id, one.id, "remove");
    assert.deepEqual(
      (await service.mcqExamResults(exam.id, 1, { batchId: one.id })).items.map((x) => x.id),
      [inOne.id],
    );
    assert.equal((await service.mcqExamResults(exam.id, 1, { batchId: two.id })).items[0].batchTitle, two.title);
    await assert.rejects(() => service.startMcqExam(exam.slug, "another", register(), code(one)), { status: 404 });
  });
  await check("public links display the saved quiz name at registration, during the quiz and on results", async () => {
    const exam = { ...input(1), kind: "workbook", title: "Vocabulary Review", status: "running", questionCount: 1 };
    const studentExam = load("src/components/mcq/McqStudentExam.tsx", {
      "@/redux/features/dashboard/mcq-exams/mcqStudentApi": {
        useGetPublicMcqQuery: () => ({ data: exam }),
        useStartPublicMcqMutation: () => [null, {}],
        useUpdatePublicMcqMutation: () => [null, {}],
      },
      "./mcq-ui": load("src/components/mcq/mcq-ui.tsx"),
      "./McqResultView": load("src/components/mcq/McqResultView.tsx", {
        "@/components/ui/global-toast": {},
        "@/lib/dashboard/mcq-marksheet": {},
      }),
    });
    const imports = {
      "next/navigation": { notFound: () => assert.fail("Unexpected 404") },
      "@/lib/dashboard/mcq-short-link": load("src/lib/dashboard/mcq-short-link.ts"),
      "@/components/mcq/McqStudentExam": studentExam,
      "@/lib/pages/mcq-metadata": previews,
      "@/lib/services/mcq-exams": {
        mcqBatchLinkDetails: async (batch, kind, number) => {
          assert.equal(batch, "002");
          assert.equal(kind, exam.kind);
          return { ...exam, slug: "a".repeat(32), number };
        },
        mcqShareDetails: async () => ({ ...exam, slug: "a".repeat(32), number: 2 }),
      },
    };
    imports["@/lib/pages/mcq-batch-page"] = load("src/lib/pages/mcq-batch-page.tsx", imports);
    const now = new Date().toISOString();
    for (const [file, params, kind] of [
      ["src/app/q/[code]/[quiz]/page.tsx", { code: "B2", quiz: "WQ3" }, "workbook"],
      ["src/app/p/[code]/[quiz]/page.tsx", { code: "B2", quiz: "PQ1" }, "practice"],
      ["src/app/m/[code]/[quiz]/page.tsx", { code: "B2", quiz: "MQ2" }, "monthly"],
      ["src/app/q/[code]/[quiz]/page.tsx", { code: "B2", quiz: "MT7" }, "monthly"],
      ["src/app/p/[code]/page.tsx", { code: "WQ2" }, "workbook"],
      ["src/app/mcq/[slug]/page.tsx", { slug: "a".repeat(32) }, "workbook"],
    ]) {
      exam.kind = kind;
      const route = load(file, imports);
      const props = { params: Promise.resolve(params), searchParams: Promise.resolve({}) };
      const meta = await route.generateMetadata(props);
      assert.equal(meta.title, exam.title);
      assert.equal(meta.openGraph.title, exam.title);
      assert.equal(meta.twitter.title, exam.title);
      if (params.quiz === "WQ3") {
        assert.equal(meta.openGraph.description, "Complete your quiz - Batch 2 · Word Book Quiz 3");
        assert.equal(meta.openGraph.images[0].url, "https://www.tpc-eng.com/og-images/tpc-kids-batch-2.jpg");
      }
      if (params.quiz) assert.equal(new URL(meta.openGraph.url).pathname, `/${file.split("/")[2]}/B2/${params.quiz}`);
      for (const state of [
        null,
        { status: "in-progress", attempt: { ...exam, id: "a", savedAnswers: [], startedAt: now, questionStartedAt: now } },
        { status: "submitted", result: { examTitle: "Work Book Quiz 2", submittedAt: now, totalTimeMs: 1000 } },
      ]) {
        exam.state = state;
        const html = renderToStaticMarkup(await route.default(props));
        if (!state) {
          assert.match(html, /Mobile number or student ID/);
          assert.equal((html.match(/<input /g) ?? []).length, 1);
          assert.doesNotMatch(html, /autoComplete="name"/i);
          assert.match(html, /Continue/);
        }
        assert.equal((html.match(/>Vocabulary Review<\/h[12]>/g) ?? []).length, 1);
        assert.doesNotMatch(html, /Work Book Quiz|Word Book Quiz \d+|Practice Quiz \d+|Monthly Test \d+/i);
      }
    }
  });
  await check("share titles use the saved name and only fall back to the category when unnamed", async () => {
    for (const [kind, prefix, fallback] of [
      ["practice", "PQ", "Practice Quiz"],
      ["monthly", "MT", "Monthly Test"],
      ["workbook", "WQ", "Word Book"],
    ]) {
      for (const [path, number, batch] of [
        [`/p/${prefix}12`, 12],
        [`/q/B2/${prefix}7`, 7, "002"],
        ["/mcq/" + "a".repeat(32)],
        ["/mcq/" + "b".repeat(32) + "?batch=001", undefined, "001"],
      ]) {
        const meta = previews.mcqMetadata(path, { kind, number, title: "Chapter 17" }, batch);
        assert.equal(meta.title, "Chapter 17");
        assert.equal(meta.openGraph.title, "Chapter 17");
        assert.equal(meta.twitter.title, "Chapter 17");
        assert.equal(previews.mcqMetadata(path, { kind, number }, batch).title, fallback);
      }
    }
  });
  await check("public preview cards use the batch, assessment kind and canonical origin", async () => {
    for (const [code, expected] of [["001", "tpc-kids-batch-1.jpg"], ["002", "tpc-kids-batch-2.jpg"], ["00A", "practice-quiz.png"]]) {
      const batch = parseInt(code, 36);
      const path = `/q/B${batch}/PQ4`;
      const meta = previews.mcqMetadata(path, { kind: "practice", number: 4, title: "Class 4" }, code);
      assert.equal(meta.openGraph.title, "Class 4");
      assert.ok(meta.openGraph.description.includes(`Batch ${batch}`));
      assert.equal(meta.openGraph.images[0].url, `https://www.tpc-eng.com/og-images/${expected}`);
      assert.equal(meta.openGraph.url, `https://www.tpc-eng.com${path}`);
      assert.equal(meta.alternates.canonical, meta.openGraph.url);
      assert.equal(meta.twitter.card, "summary_large_image");
      assert.deepEqual(meta.twitter.images, meta.openGraph.images);
      assert.equal(meta.robots.index, false);
    }
    const monthly = previews.mcqMetadata("/p/MT12", { kind: "monthly", number: 12 });
    assert.equal(monthly.title, "Monthly Test");
    assert.match(monthly.openGraph.images[0].url, /monthly-test\.png$/);
    assert.equal(social.pageCard("/kids-spoken-english/class-materials"), "materials");
    assert.equal(social.pageCard("/ielts-preparation"), "ielts");
    assert.equal(social.canonicalPageUrl("/about-us", "http://localhost:3000/"), "https://www.tpc-eng.com/about-us");
  });
  await check("new B/PQ pages preserve the context and reject invalid or unassigned codes", async () => {
    const batch = await service.saveMcqBatch({ title: "Route test" });
    const exam = await service.saveMcqExam({ ...input(1), batchId: batch.id });
    const batchCode = (await service.mcqBatchOptions()).find((item) => item.id === batch.id).shortCode;
    const quizOption = (await service.mcqQuizOptions()).find((item) => item.id === exam.id);
    const quizCode = quizOption.shortCode;
    const batchQuizNumber = quizOption.batchLinkNumbers[batch.id];
    const component = () => null;
    const imports = {
      "next/navigation": {
        notFound: () => {
          throw new Error("not found");
        },
      },
      "@/lib/dashboard/mcq-short-link": load("src/lib/dashboard/mcq-short-link.ts"),
      "@/components/mcq/McqStudentExam": { default: component },
      "@/lib/pages/mcq-metadata": previews,
      "@/lib/services/mcq-exams": service,
    };
    imports["@/lib/pages/mcq-batch-page"] = load("src/lib/pages/mcq-batch-page.tsx", imports);
    const { default: standalone, generateMetadata: standaloneMeta } = load("src/app/p/[code]/page.tsx", imports);
    const { default: batchPage, generateMetadata: batchMeta } = load("src/app/q/[code]/[quiz]/page.tsx", imports);
    const { generateMetadata: slugMeta } = load("src/app/mcq/[slug]/page.tsx", imports);
    const b = `B${parseInt(batchCode, 36)}`;
    const q = `PQ${parseInt(quizCode, 36)}`;
    assert.equal((await standalone({ params: Promise.resolve({ code: q }) })).props.slug, exam.slug);
    const batchQuiz = `PQ${batchQuizNumber}`;
    const page = await batchPage({ params: Promise.resolve({ code: b, quiz: batchQuiz }) });
    assert.equal(page.props.slug, exam.slug);
    assert.equal(page.props.batchCode, batchCode);
    const preview = await batchMeta({ params: Promise.resolve({ code: b, quiz: batchQuiz }) });
    assert.equal(preview.title, exam.title);
    assert.equal((await standaloneMeta({ params: Promise.resolve({ code: q }) })).title, exam.title);
    const direct = await slugMeta({
      params: Promise.resolve({ slug: exam.slug }),
      searchParams: Promise.resolve({ batch: batchCode, mobile: "private", token: "secret" }),
    });
    assert.equal(direct.title, preview.title);
    assert.equal(direct.openGraph.url, `https://www.tpc-eng.com/mcq/${exam.slug}?batch=${batchCode}`);
    assert.doesNotMatch(JSON.stringify(direct), /Question 1|private|secret|correctOptionIndex/);
    const draft = await service.saveMcqExam({ ...input(1), title: "Draft subject", status: "draft" });
    assert.equal((await service.mcqShareDetails({ slug: draft.slug })).title, undefined);
    await assert.rejects(() => batchPage({ params: Promise.resolve({ code: "B0", quiz: q }) }), /not found/);
    await assert.rejects(() => batchPage({ params: Promise.resolve({ code: b, quiz: "PQ99999" }) }), /not found/);
    const shortLinks = load("src/lib/dashboard/mcq-short-link.ts");
    const route = load("src/app/q/[code]/route.ts", {
      "@/lib/dashboard/mcq-short-link": shortLinks,
      "@/lib/services/mcq-exams": service,
      "@/app/api/lib/api-rate-limit": { rateLimitDistributed: async () => null },
    });
    const oldCode = batchCode + quizCode;
    const response = await route.GET(new Request(`https://example.com/q/${oldCode}`), {
      params: Promise.resolve({ code: oldCode }),
    });
    assert.equal(response.headers.get("location"), `https://example.com/mcq/${exam.slug}?batch=${batchCode}`);
  });
  await check("batch links fill gaps independently for each batch and assessment type", async () => {
    const one = await service.saveMcqBatch({ title: "Gap batch one" });
    const two = await service.saveMcqBatch({ title: "Gap batch two" });
    const batchOptions = await service.mcqBatchOptions();
    const code = (batch) => batchOptions.find((item) => item.id === batch.id).shortCode;
    const quizzes = [];
    for (let i = 0; i < 5; i++) quizzes.push(await service.saveMcqExam({ ...input(1), batchId: one.id }));
    await service.assignMcqExam(quizzes[4].id, two.id, "add");
    await service.deleteMcqExam(quizzes[2].id);
    const replacement = await service.saveMcqExam({ ...input(1), batchId: one.id });
    const monthly = await service.saveMcqExam({ ...input(1), batchId: one.id, kind: "monthly" });
    const options = await service.mcqQuizOptions();
    const option = (exam) => options.find((item) => item.id === exam.id);
    assert.equal(option(replacement).batchLinkNumbers[one.id], 3);
    assert.equal(option(quizzes[4]).batchLinkNumbers[one.id], 5);
    assert.equal(option(quizzes[4]).batchLinkNumbers[two.id], 1);
    assert.equal(option(monthly).batchLinkNumbers[one.id], 1);
    assert.equal(await service.mcqBatchLinkTarget(code(one), "practice", 3), replacement.slug);
    assert.equal(await service.mcqBatchLinkTarget(code(two), "practice", 1), quizzes[4].slug);
    assert.equal(await service.mcqBatchLinkTarget(code(one), "monthly", 1), monthly.slug);
    assert.equal(await service.mcqBatchLinkTarget(code(two), "monthly", 1), null);
  });
  await check("the assessment picker searches and pages all kinds, including assigned and legacy entries", async () => {
    const route = load("src/app/api/dashboard/mcq/v1/route.ts", {
      "@/app/api/lib/mcq-exam-access": {
        authorizeMcqAdmin: async () => null,
        mcqJson: (value) => Response.json(value),
        mcqError: (error) => Response.json({ error: error.message }, { status: error.status ?? 500 }),
        mcqPage: (value) => Number(value || 1),
      },
      "@/lib/services/mcq-exams": service,
    });
    const get = (params) => route.GET(new Request("http://local?choices=true&" + new URLSearchParams(params)));
    const original = exams.rows;
    try {
      exams.rows = Array.from({ length: 107 }, (_, i) => ({
        id: "choice-" + i,
        _id: "choice-" + i,
        title: "Chapter " + (i + 1),
        ...(i ? { kind: "practice", batchIds: ["a", "b"] } : { batchId: "b" }),
        questions: input().questions,
      }));
      exams.rows.push(
        { _id: "test", id: "test", title: "Monthly [1]", kind: "monthly", status: "draft" },
        { _id: "book", id: "book", title: "Chapter 2", kind: "workbook", status: "closed" },
        { _id: "hidden", id: "hidden", title: "Removing", kind: "practice", deleting: true },
      );
      const all = [];
      for (let page = 1; page <= 11; page++) {
        const result = await (await get({ kind: "practice", page })).json();
        assert.equal(result.total, 107);
        assert.equal(result.page, page);
        assert.equal(result.items.length, page === 11 ? 7 : 10);
        all.push(...result.items);
      }
      assert.deepEqual(all.map((item) => item.title), Array.from({ length: 107 }, (_, i) => "Chapter " + (i + 1)));
      assert.deepEqual(all[0].batchIds, ["b"]);
      assert.deepEqual(all[1].batchIds, ["a", "b"]);
      assert.equal(all[0].status, "running");
      assert.ok(all.every((item) => !("questions" in item)));
      assert.equal((await (await get({ kind: "practice", q: "chapter 107" })).json()).items[0].id, "choice-106");
      assert.equal((await (await get({ kind: "monthly", q: "[1]" })).json()).items[0].status, "draft");
      assert.equal((await (await get({ kind: "workbook" })).json()).items[0].status, "closed");
      assert.equal((await (await get({ kind: "workbook", q: "not present" })).json()).total, 0);
      assert.equal((await get({ kind: "unknown" })).status, 400);
      assert.equal((await get({})).status, 400);
    } finally {
      exams.rows = original;
    }
  });
  await check("Word Book links resolve separately from practice and monthly links, including legacy quizzes", async () => {
    const batch = await service.saveMcqBatch({ title: "Word Book links" });
    const code = (await service.mcqBatchOptions()).find((item) => item.id === batch.id).shortCode;
    const create = (kind, title) => service.saveMcqExam({ ...input(), batchId: batch.id, kind, title });
    const practice = await create("practice", "Practice Quiz One");
    delete exams.rows.find((row) => row.id === practice.id).kind;
    const monthly = await create("monthly", "Monthly Test One");
    const workbook = await create("workbook", "Word Book One");
    for (const [kind, exam] of [["practice", practice], ["monthly", monthly], ["workbook", workbook]]) {
      const listing = await service.listMcqExams(1, batch.id, kind);
      assert.deepEqual(listing.items.map((item) => item.id), [exam.id]);
      assert.equal(await service.mcqBatchLinkTarget(code, kind, 1), exam.slug);
    }
    const links = load("src/lib/dashboard/mcq-short-link.ts");
    const imports = {
      "next/navigation": { notFound: () => { throw new Error("not found"); } },
      "@/lib/dashboard/mcq-short-link": links,
      "@/components/mcq/McqStudentExam": { default: () => null },
      "@/lib/pages/mcq-metadata": previews,
      "@/lib/services/mcq-exams": service,
      "@/app/api/lib/api-rate-limit": { rateLimitDistributed: async () => null },
    };
    const standalone = load("src/app/p/[code]/page.tsx", imports);
    imports["@/lib/pages/mcq-batch-page"] = load("src/lib/pages/mcq-batch-page.tsx", imports);
    const grouped = load("src/app/q/[code]/[quiz]/page.tsx", imports);
    const alias = load("src/app/q/[code]/route.ts", imports);
    const item = (await service.mcqQuizOptions()).find((option) => option.id === workbook.id);
    assert.equal(item.shareAlias, "wq-1");
    assert.equal(links.mcqSharePath(item.slug, undefined, code, item.shareAlias, item.kind), "/mcq/" + item.slug + "?batch=" + code);
    const redirect = await alias.GET(new Request("https://example.com/q/wq-1"), { params: Promise.resolve({ code: "wq-1" }) });
    assert.equal(redirect.headers.get("location"), "https://example.com/mcq/" + workbook.slug);
    const number = parseInt(item.shortCode, 36);
    assert.equal(links.mcqSharePath(item.slug, item.shortCode, undefined, item.shareAlias), "/p/WQ" + number);
    const params = Promise.resolve({ code: "WQ" + number });
    assert.equal((await standalone.default({ params })).props.slug, workbook.slug);
    const meta = await standalone.generateMetadata({ params });
    assert.equal(meta.title, workbook.title);
    assert.match(meta.openGraph.images[0].url, /word-book\.png$/);
    await assert.rejects(() => standalone.default({ params: Promise.resolve({ code: "PQ" + number }) }), /not found/);
    const page = await grouped.default({ params: Promise.resolve({ code: "B" + parseInt(code, 36), quiz: "WQ1" }) });
    assert.equal(page.props.slug, workbook.slug);
    assert.equal(page.props.batchCode, code);
  });
  await check("Word Book MCQs are graded per batch and reported independently", async () => {
    const one = await service.saveMcqBatch({ title: "Word Book A" });
    const two = await service.saveMcqBatch({ title: "Word Book B" });
    const codes = await service.mcqBatchOptions();
    const code = (batch) => codes.find((item) => item.id === batch.id).shortCode;
    const exam = await service.saveMcqExam({ ...input(2, 1), title: "Word Book chapter", kind: "workbook" });
    assert.deepEqual(exam.batchIds, []);
    for (const batch of [one, two]) await service.assignMcqExam(exam.id, batch.id, "add");
    const edited = await service.saveMcqExam({ ...input(2, 1), title: exam.title }, exam.id);
    assert.equal(edited.kind, "workbook");
    const before = await service.mcqDashboardSummary();
    const mobile = "01543210987";
    const info = await service.publicMcqExam(exam.slug, "student", code(one));
    assert.equal(info.kind, "workbook");
    assert.equal(info.batchTitle, one.title);
    assert.doesNotMatch(JSON.stringify(info), /correctOptionIndex/);
    const state = await service.startMcqExam(exam.slug, "student", register(mobile), code(one));
    assert.doesNotMatch(JSON.stringify(state), /correctOptionIndex/);
    const body = { attemptId: state.attempt.id, answers: [0, 0], questionTimesMs: [1200, 900] };
    const submitted = await service.submitMcqExam(exam.slug, "student", body, code(one));
    assert.equal(submitted.result.score, 2);
    assert.equal(submitted.result.totalMarks, 4);
    assert.equal(submitted.result.batchId, one.id);
    assert.equal(submitted.result.kind, "workbook");
    const summary = await service.mcqDashboardSummary();
    assert.equal(summary.practiceStudents, before.practiceStudents);
    assert.equal(summary.monthlyStudents, before.monthlyStudents);
    assert.equal(summary.workbookStudents, 1);
    assert.deepEqual(summary.bestWorkbook, { title: exam.title, average: 50 });
    assert.deepEqual(summary.worstWorkbook, summary.bestWorkbook);
    const report = await service.getMcqStudentReport(mobile);
    assert.equal(report.results[0].kind, "workbook");
    const batches = await service.getMcqStudentBatches(mobile);
    assert.equal(batches[0].quizzes[0].kind, "workbook");
    assert.equal(batches[0].quizzes[0].participation, "completed");
    await assert.rejects(() => service.startMcqExam(exam.slug, "student", register(mobile), code(one)), { status: 403 });
    assert.equal((await finish(exam, "student", register(mobile), code(two))).score, 4);
    await service.assignMcqExam(exam.id, one.id, "remove");
    assert.equal(await service.mcqBatchLinkTarget(code(one), "workbook", 1), null);
    assert.equal(await service.mcqBatchLinkTarget(code(two), "workbook", 1), exam.slug);
    assert.equal((await service.mcqExamResults(exam.id, 1, { batchId: one.id })).items[0].id, submitted.result.id);
  });
  await check("moves between all six library pairs keep the original assessment and protect stale edits", async () => {
    const route = load("src/app/api/dashboard/mcq/v1/route.ts", {
      "@/app/api/lib/mcq-exam-access": {
        authorizeMcqAdmin: async (request) => request.headers.has("deny") ? new Response(null, { status: 403 }) : null,
        mcqJson: (value) => Response.json(value),
        mcqError: (error) => Response.json({ error: error.message }, { status: error.status ?? 500 }),
      },
      "@/lib/services/mcq-exams": service,
    });
    const move = (body, method = "PATCH", headers = {}) =>
      route[method](new Request("http://local?move=true", { method, headers, body: JSON.stringify(body) }));
    const draft = await service.saveMcqExam({ ...input(0), title: "Move draft", status: "draft" });
    const request = { id: draft.id, from: "practice", to: "monthly" };
    assert.equal((await move(request, "PATCH", { deny: "true" })).status, 403);
    assert.equal((await move(request, "POST")).status, 400);
    for (const invalid of [{ id: null }, { id: "" }, { from: "other" }, { to: "other" }, { to: "practice" }])
      assert.equal((await move({ ...request, ...invalid })).status, 400);
    assert.equal((await move({ ...request, id: "missing" })).status, 404);
    assert.deepEqual(await service.getMcqExam(draft.id), draft);
    const count = exams.rows.length;
    let from = "practice";
    for (const to of ["monthly", "workbook", "practice", "workbook", "monthly", "practice"]) {
      now += 1000;
      const body = { id: draft.id, from, to, title: "Ignored", batchId: "ignored" };
      const response = await move(body);
      assert.equal(response.status, 200);
      assert.deepEqual(await response.json(), { id: draft.id, kind: to });
      assert.equal((await move(body)).status, 409);
      assert.deepEqual(await service.getMcqExam(draft.id), { ...draft, kind: to, updatedAt: new Date().toISOString() });
      assert.equal(exams.rows.length, count);
      await assert.rejects(() => service.saveMcqExam({ ...input(), kind: from }, draft.id), { status: 409 });
      from = to;
    }
  });
  await check("moving a shared legacy quiz keeps attempts and assigns valid links in both batches", async () => {
    const one = await service.saveMcqBatch({ title: "Move first" });
    const two = await service.saveMcqBatch({ title: "Move second" });
    const codes = await service.mcqBatchOptions();
    const code = (batch) => codes.find((item) => item.id === batch.id).shortCode;
    const other = await service.saveMcqExam({ ...input(), kind: "monthly", batchId: one.id });
    const quiz = await service.saveMcqExam({ ...input(1, 1), batchId: one.id });
    await service.assignMcqExam(quiz.id, two.id, "add");
    delete exams.rows.find((row) => row.id === quiz.id).kind;
    const original = (await service.listMcqExams(1, one.id, "practice")).items[0];
    const mobile = "01765439876";
    const result = await finish(quiz, "moving", register(mobile), code(one));
    await service.moveMcqExam(quiz.id, "practice", "monthly");
    assert.equal(await service.mcqBatchLinkTarget(code(one), "monthly", 1), other.slug);
    for (const [batch, number] of [[one, 2], [two, 1]]) {
      assert.equal(await service.mcqBatchLinkTarget(code(batch), "practice", 1), null);
      assert.equal(await service.mcqBatchLinkTarget(code(batch), "monthly", number), quiz.slug);
      assert.equal((await service.listMcqExams(1, batch.id, "practice")).total, 0);
      const moved = (await service.listMcqExams(1, batch.id, "monthly")).items.find((item) => item.id === quiz.id);
      assert.deepEqual(moved.batchIds, [one.id, two.id]);
      assert.equal(moved.batchLinkNumbers[batch.id], number);
      assert.equal(moved.shortCode, original.shortCode);
      assert.equal(moved.shareAlias, original.shareAlias);
      assert.equal(moved.slug, quiz.slug);
    }
    assert.equal((await service.mcqShareDetails({ shortCode: original.shortCode })).kind, "monthly");
    assert.deepEqual((await service.getMcqExam(quiz.id)).questions, quiz.questions);
    assert.deepEqual(await service.mcqExamResult(quiz.id, result.id), result);
    await assert.rejects(() => service.startMcqExam(quiz.slug, "moving", register(mobile), code(one)), { status: 403 });

    // A transient write failure can leave one link missing and the next one under its old prefix.
    const log = console.error;
    try {
      console.error = () => {};
      batchLinks.failInsert = true;
      const moved = await service.moveMcqExam(quiz.id, "monthly", "workbook");
      assert.equal(moved.linksPending, true);
    } finally {
      batchLinks.failInsert = false;
      console.error = log;
    }
    const recovered = (await service.mcqQuizOptions()).find((item) => item.id === quiz.id);
    assert.equal(recovered.kind, "workbook");
    for (const batch of [one, two]) {
      const number = recovered.batchLinkNumbers[batch.id];
      assert.equal(await service.mcqBatchLinkTarget(code(batch), "workbook", number), quiz.slug);
      assert.equal(batchLinks.rows.filter((link) => link.examId === quiz.id && link.batchId === batch.id).length, 1);
    }
  });
  await check("only editors can move items and each library offers exactly the other two destinations", async () => {
    const item = { id: "move-id", title: "Sample", status: "draft", questionCount: 0, totalMarks: 0, participants: 0 };
    const imports = {
      "@/components/ui/global-toast": { toast: {} },
      "@/redux/features/dashboard/mcq-exams/mcqExamsSlice": {
        useGetMcqExamsQuery: () => ({ currentData: { items: [item], total: 1 } }),
        useDeleteMcqExamMutation: () => [null, {}],
        useMoveMcqExamMutation: () => [null, { isLoading: false }],
      },
      "./mcq-ui": load("src/components/mcq/mcq-ui.tsx"),
    };
    const MoveDialog = load("src/components/mcq/McqMoveDialog.tsx", {
      ...imports,
      "@/components/ui/loading-state": loading,
      "@base-ui/react/dialog": {
        Dialog: { Root: ({ children }) => children, Portal: "div", Backdrop: "div", Popup: "div", Title: "h2", Description: "p", Close: "button" },
      },
    }).default;
    const Library = load("src/components/mcq/McqLibrary.tsx", {
      ...imports,
      "@/components/ui/loading-state": loading,
      "@/components/confirm-delete-provider": { useConfirmDelete: () => async () => false },
      "@/lib/dashboard/mcq-short-link": load("src/lib/dashboard/mcq-short-link.ts"),
      "./McqDownload": { McqExamDownload: () => null },
      "./McqMoveDialog": { default: MoveDialog },
      "./McqNameSort": load("src/components/mcq/McqNameSort.tsx"),
    }).default;
    for (const kind of rules.MCQ_KINDS) {
      const library = (canUpdate) => renderToStaticMarkup(React.createElement(Library, { kind, canUpdate }));
      assert.match(library(true), /aria-label="Move Sample"/);
      assert.doesNotMatch(library(false), /aria-label="Move Sample"/);
      const html = renderToStaticMarkup(React.createElement(MoveDialog, { item, from: kind }));
      assert.deepEqual([...html.matchAll(/name="destination" value="(\w+)"/g)].map((m) => m[1]), rules.MCQ_KINDS.filter((k) => k !== kind));
      assert.match(html, /disabled=""[^>]*>Move<\/button>/);
    }
  });
  await check("settings lists mobile first, hides history in the list and limits editing to editors", async () => {
    const contact = { name: "Sample Student", mobile: "01745678005", oldMobiles: ["01745678006"] };
    const sharedRows = ["Zara", "Rafi"].map((name) => ({ name, mobile: "01745678007", shared: true, oldMobiles: [] }));
    const Settings = load("src/components/mcq/McqStudentSettings.tsx", {
      "@/components/ui/global-toast": {},
      "@/components/ui/loading-state": loading,
      "./mcq-ui": load("src/components/mcq/mcq-ui.tsx"),
      "@/redux/features/dashboard/mcq-exams/mcqExamsSlice": {
        useGetMcqStudentContactsQuery: () => ({ currentData: { items: [contact, ...sharedRows], total: 2 } }),
      },
    }).default;
    const render = (canUpdate) => renderToStaticMarkup(React.createElement(Settings, { canUpdate }));
    const html = render(true);
    assert.match(html, /href="\/result\/student"/);
    assert.ok(html.includes(contact.mobile) && html.indexOf(contact.mobile) < html.indexOf(contact.name));
    assert.ok(!html.includes(contact.oldMobiles[0]));
    assert.match(html, /aria-label="Edit Sample Student"/);
    assert.match(html, /Mobile numbers with multiple names/);
    for (const row of sharedRows) {
      const label = 'aria-label="Edit ' + row.name + ' on ' + row.mobile + '"';
      assert.ok(html.includes(label) && html.indexOf(label) < html.indexOf(contact.mobile));
      assert.ok(!render(false).includes(label));
    }
    assert.match(render(false), /aria-label="View Sample Student"/);
    assert.doesNotMatch(render(false), /aria-label="Edit Sample Student"/);
  });
  await check("shared numbers stay together above single names across pages and edits affect only the chosen name", async () => {
    const shared = "01788880001", separate = "01788880002", taken = "01788880003";
    const batch = await service.saveMcqBatch({ title: "Shared mobile group" });
    const code = (await service.mcqBatchOptions()).find((item) => item.id === batch.id).shortCode;
    const quiz = await service.saveMcqExam({ ...input(1, 3), batchId: batch.id });
    const other = await service.saveMcqExam(input(1, 2));
    const first = await finish(quiz, "shared-one", register(shared, "Zara"), code);
    const second = await finish(quiz, "shared-two", register(shared, "Zaid"), code);
    await finish(other, "shared-three", register(shared, "Zhara"));
    const active = await service.startMcqExam(quiz.slug, "shared-four", register(shared, "Zara"), code);
    await finish(other, "occupied", register(taken, "Already taken"));
    for (let i = 10; i < 36; i++) await finish(other, "single-" + i, register("017888800" + i, "A student " + i));
    const page = await service.listMcqStudentContacts(1, "0178888");
    assert.equal(page.total, 28);
    assert.deepEqual(page.items.slice(0, 3).map((row) => row.name), ["Zaid", "Zara", "Zhara"]);
    assert.ok(page.items.slice(0, 3).every((row) => row.shared && row.mobile === shared));
    assert.equal(page.items.length, 27);
    assert.equal((await service.listMcqStudentContacts(2, "0178888")).items.length, 3);
    assert.deepEqual((await service.listMcqStudentContacts(1, "zhara")).items, page.items.slice(0, 3));
    const edit = (currentName, mobile, name) =>
      service.updateMcqStudent({ currentMobile: shared, currentName, mobile, name });
    await assert.rejects(() => edit(undefined, separate, "Zara"), { status: 409 });
    await assert.rejects(() => edit("Zara", taken, "Zara"), { status: 409 });
    await edit("Zhara", shared, "Zara");
    await assert.rejects(() => edit("Zhara", separate, "Zara"), { status: 409 });
    assert.deepEqual((await service.listMcqStudentContacts(1, shared)).items.map((row) => row.name), ["Zaid", "Zara"]);
    const contact = await edit("Zara", separate, "Zara Khan");
    assert.deepEqual(contact, { name: "Zara Khan", mobile: separate, oldMobiles: [shared] });
    assert.deepEqual((await service.listMcqStudentContacts(1, separate)).items, [contact]);
    assert.deepEqual((await service.listMcqStudentContacts(1, shared)).items, [
      { mobile: shared, name: "Zaid", oldMobiles: [] },
    ]);
    const remaining = await service.getMcqStudentReport(shared);
    const moved = await service.getMcqStudentReport(separate);
    assert.deepEqual(remaining.results.map((row) => row.id), [second.id]);
    assert.equal(remaining.results[0].attemptNumber, 1);
    assert.equal(moved.results.length, 2);
    assert.ok(moved.results.some((row) => row.id === first.id));
    assert.ok(moved.results.every((row) => row.studentName === "Zara Khan" && row.mobile === separate));
    const route = load("src/app/api/result/student/v1/route.ts", {
      "@/app/api/lib/api-rate-limit": { rateLimitDistributed: async () => null },
      "@/lib/services/mcq-exams": service,
    });
    const detail = (mobile, attemptId) => route.POST(new Request("http://local/api/result/student/v1", {
      method: "POST", body: JSON.stringify({ mobile, examId: quiz.id, attemptId }),
    }));
    assert.equal((await detail(shared, first.id)).status, 404);
    assert.equal((await detail(shared, second.id)).status, 200);
    assert.equal((await detail(separate, first.id)).status, 200);
    assert.equal((await detail(separate, second.id)).status, 404);
    const resume = await service.startMcqExam(quiz.slug, "shared-four", register(separate), code);
    assert.equal(resume.attempt.id, active.attempt.id);
    assert.equal(resume.attempt.attemptNumber, 2);
    assert.equal((await finish(quiz, "shared-five", register(shared, "Zaid"), code)).attemptNumber, 2);
    await finish(quiz, "shared-four", register(separate), code);
    assert.equal((await finish(quiz, "shared-six", register(separate), code)).attemptNumber, 3);
    await assert.rejects(() => service.startMcqExam(quiz.slug, "shared-limit", register(separate), code), { status: 403 });
    const changed = await service.updateMcqStudent({
      currentMobile: separate, currentName: "Zara Khan", mobile: "01788880004", name: "Zara Khan",
    });
    assert.deepEqual(changed.oldMobiles, [separate, shared]);
    assert.equal((await service.getMcqStudentReport(shared)).name, "Zaid");
    const kept = await service.startMcqExam(quiz.slug, "shared-seven", register(shared, "Mina"), code);
    await edit("Zaid", "01788880005", "Zaid");
    const stillActive = await service.startMcqExam(quiz.slug, "shared-seven", register(shared, "Mina"), code);
    assert.equal(stillActive.attempt.id, kept.attempt.id);
    assert.equal(stillActive.attempt.attemptNumber, 1);
    assert.equal((await service.getMcqStudentReport(shared)).results.length, 0);
    assert.equal((await service.getMcqStudentReport("01788880005")).results.length, 2);
  });
  await check("student edits preserve history, attempts and quotas while public lookups only accept the current number", async () => {
    const original = "01745678001", second = "01745678002", current = "01745678003", taken = "01745678004";
    const batch = await service.saveMcqBatch({ title: "Settings batch" });
    const code = (await service.mcqBatchOptions()).find((item) => item.id === batch.id).shortCode;
    const exam = await service.saveMcqExam({ ...input(1, 2), batchId: batch.id });
    const first = await finish(exam, "student-first", register(original, "Initial"), code);
    const active = await service.startMcqExam(exam.slug, "student-next", register(original, "Initial"), code);
    await finish(exam, "another-student", register(taken, "Other"), code);
    const admin = load("src/app/api/dashboard/mcq/v1/route.ts", {
      "@/app/api/lib/mcq-exam-access": {
        authorizeMcqAdmin: async () => null,
        mcqJson: (value) => Response.json(value),
        mcqPage: () => 1,
        mcqError: (error) => { throw error; },
      },
      "@/lib/services/mcq-exams": service,
    });
    const edit = async (currentMobile, mobile, name = "Updated") => {
      const response = await admin.PATCH(new Request("http://local?contacts=true", {
        method: "PATCH", body: JSON.stringify({ currentMobile, mobile, name }),
      }));
      return response.json();
    };
    await assert.rejects(() => edit(original, taken), { status: 409 });
    await assert.rejects(() => edit(original, "0170000000"), { status: 400 });
    await assert.rejects(() => edit(original, second, "  "), { status: 400 });
    assert.deepEqual((await edit(original, original, "Name only")).oldMobiles, []);
    assert.deepEqual((await edit(original, second)).oldMobiles, [original]);
    await assert.rejects(() => edit(taken, original), { status: 409 });
    await assert.rejects(() => edit(original, current), { status: 404 });
    const contact = await edit(second, "+88" + current);
    assert.deepEqual(contact, { mobile: current, name: "Updated", oldMobiles: [second, original] });
    const directory = await admin.GET(new Request("http://local?contacts=true&q=" + current));
    assert.deepEqual((await directory.json()).items, [contact]);
    const resumed = await service.startMcqExam(exam.slug, "student-next", register(current), code);
    assert.equal(resumed.attempt.id, active.attempt.id);
    assert.equal(resumed.attempt.studentName, "Updated");
    await finish(exam, "student-next", register(current), code);
    await assert.rejects(() => service.startMcqExam(exam.slug, "extra", register(current), code), { status: 403 });
    await assert.rejects(() => service.startMcqExam(exam.slug, "old", register(original), code), { status: 409 });
    const next = await service.saveMcqExam(input(1));
    assert.equal((await finish(next, "future", register(current, "Old spelling"))).studentName, "Updated");

    const route = load("src/app/api/result/student/v1/route.ts", {
      "@/app/api/lib/api-rate-limit": { rateLimitDistributed: async () => null },
      "@/lib/services/mcq-exams": service,
    });
    const lookup = (mobile, details = {}) => route.POST(new Request("http://local/api/result/student/v1", {
      method: "POST", body: JSON.stringify({ mobile, ...details }),
    }));
    const detail = { examId: exam.id, attemptId: first.id };
    for (const old of [original, second]) {
      assert.equal((await lookup(old)).status, 404);
      assert.equal((await lookup(old, detail)).status, 404);
    }
    const report = await (await lookup(current)).json();
    assert.equal(report.name, "Updated");
    assert.equal(report.results.length, 3);
    assert.ok(report.results.every((row) => row.mobile === current && row.studentName === "Updated"));
    assert.equal(report.batches[0].id, batch.id);
    assert.doesNotMatch(JSON.stringify(report), new RegExp([original, second, "oldMobiles"].join("|")));
    const result = await (await lookup(current, detail)).json();
    assert.equal(result.mobile, current);
    assert.equal(result.score, first.score);
    assert.equal((await service.getMcqStudentReport(taken)).name, "Other");
    assert.deepEqual((await edit(current, original)).oldMobiles, [current, second]);
  });
  await check("number-first registration asks for a missing name without a reservation and reuses a stable student ID", async () => {
    const batch = await service.saveMcqBatch({ title: "Registration" });
    const code = (await service.mcqBatchOptions()).find((row) => row.id === batch.id).shortCode;
    const quiz = await service.saveMcqExam({ ...input(1, 2), kind: "workbook", batchId: batch.id });
    const mobile = "01988776001";
    const first = { identifier: mobile, attemptId: randomUUID() };
    const start = (body, token = "new") => service.startMcqExam(quiz.slug, token, body, code);
    const before = [accounts.rows.length, attempts.rows.length, profiles.rows.length, studentIds.rows.length];
    assert.deepEqual(await start(first), { status: "name-required", reason: "new" });
    assert.deepEqual(await start({ ...first, identifier: "999999" }), { status: "name-required", reason: "unknown-id" });
    await assert.rejects(() => start({ ...first, identifier: "bad" }), { status: 400 });
    assert.deepEqual([accounts.rows.length, attempts.rows.length, profiles.rows.length, studentIds.rows.length], before);
    const one = await start({ ...first, name: "  Mira  " });
    const id = one.attempt.studentId;
    assert.equal(studentIds.rows[0]._id, "270001");
    assert.match(id, /^\d{6}$/);
    assert.equal(one.attempt.studentName, "Mira");
    assert.equal((await start(first)).attempt.id, one.attempt.id);
    await finish(quiz, "new", { ...first, name: "Mira" }, code);
    const again = { identifier: id, attemptId: randomUUID() };
    const byId = await start(again, "id-session");
    assert.equal(byId.attempt.studentName, "Mira");
    assert.equal(byId.attempt.attemptNumber, 2);
    assert.equal(byId.attempt.studentId, id);
    assert.ok(!JSON.stringify(byId).includes(mobile));
    const result = await finish(quiz, "id-session", again, code);
    assert.equal(result.studentId, id);
    assert.ok(!JSON.stringify(result).includes(mobile));
    assert.ok(!JSON.stringify(await service.publicMcqExam(quiz.slug, "id-session", code)).includes(mobile));
    assert.equal((await service.getMcqStudentReport(mobile)).results.length, 2);
    await assert.rejects(() => start({ identifier: mobile, attemptId: randomUUID() }, "over"), { status: 403 });
    const next = await service.saveMcqExam({ ...input(1), kind: "monthly", batchId: batch.id });
    const known = await finish(next, "phone", { identifier: "+88" + mobile, attemptId: randomUUID() }, code);
    assert.equal(known.studentId, id);
    assert.equal(known.studentName, "Mira");
    const updated = "01988776002";
    await service.updateMcqStudent({ currentMobile: mobile, currentName: "Mira", mobile: updated, name: "Mira Ali" });
    await assert.rejects(() => service.startMcqExam(next.slug, "old", { identifier: mobile, attemptId: randomUUID() }, code), { status: 409 });
    const renamed = await finish(next, "renamed", { identifier: id, attemptId: randomUUID() }, code);
    assert.equal(renamed.studentName, "Mira Ali");
    assert.equal((await service.getMcqStudentReport(updated)).results.length, 4);
  });
  await check("registration resolves legacy and registered names and disambiguates a shared number privately", async () => {
    const quiz = await service.saveMcqExam(input(1, 5));
    const shared = "01988776003";
    const registerBy = (identifier, name) => ({ identifier, name, attemptId: randomUUID() });
    const first = await finish(quiz, "legacy-one", register(shared, "Nira"));
    await finish(quiz, "legacy-two", register(shared, "Rita"));
    assert.deepEqual(await service.startMcqExam(quiz.slug, "family", registerBy(shared)), {
      status: "name-required", reason: "shared",
    });
    await assert.rejects(() => service.startMcqExam(quiz.slug, "family", registerBy(shared, "Wrong")), { status: 400 });
    const selected = await finish(quiz, "family", registerBy(shared, "rita"));
    assert.equal(selected.studentName, "Rita");
    assert.notEqual(selected.studentId, first.studentId);
    const direct = await finish(quiz, "family-two", registerBy(first.studentId));
    assert.equal(direct.studentName, "Nira");
    await service.updateMcqStudent({ currentMobile: shared, currentName: "Rita", mobile: "01988776004", name: "Rita B" });
    assert.equal((await finish(quiz, "moved", registerBy(selected.studentId))).studentName, "Rita B");
    const accountPhone = "01988776005";
    users.rows.push({ mobileNumber: "+88" + accountPhone, name: "Already registered" });
    assert.equal((await finish(quiz, "account", registerBy(accountPhone))).studentName, "Already registered");
    const legacy = "01988776006";
    await finish(quiz, "old-student", register(legacy, "Existing student"));
    await studentIds.deleteOne({ mobile: legacy });
    await profiles.deleteOne({ numbers: legacy });
    assert.equal((await finish(quiz, "old-student-2", registerBy(legacy))).studentName, "Existing student");
  });
  console.log(`Public MCQ exams: ${passed} scenarios passed, without live database writes.`);
})()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => {
    global.Date = RealDate;
  });
