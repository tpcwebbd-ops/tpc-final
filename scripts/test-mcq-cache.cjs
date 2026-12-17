/* RTK Query cache checks with a controlled backend. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");
const { configureStore } = require("@reduxjs/toolkit");
const { createApi } = require("@reduxjs/toolkit/query/react");
function load(file, imports = {}) {
  const module = { exports: {} };
  const code = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  new Function("require", "module", "exports", code)(
    (id) => (Object.hasOwn(imports, id) ? imports[id] : require(id)),
    module,
    module.exports,
  );
  return module.exports;
}
const rules = load("src/lib/dashboard/mcq-exams.ts");
const questions = [{ id: "q", question: "Question", options: ["a", "b", "c"], correctOptionIndex: 0, marks: 2 }];
let exam = {
  id: "exam",
  title: "Before",
  status: "running",
  maxAttempts: 3,
  kind: "practice",
  questions,
  batchId: null,
  batchIds: [],
  slug: "slug",
  createdAt: "2026-01-01",
  updatedAt: "2026-01-01",
};
let finish;
let reads = 0;
const summary = () => ({ ...exam, questionCount: 1, totalMarks: 2, participants: 0, completedAttempts: 0 });
const api = createApi({
  reducerPath: "api",
  baseQuery: async (request) => {
    if (request.method)
      return await new Promise((resolve) => {
        finish = resolve;
      });
    reads++;
    if (request.params?.id) return { data: structuredClone(exam) };
    if (request.params?.quizOptions)
      return {
        data: [
          {
            id: exam.id,
            title: exam.title,
            slug: exam.slug,
            status: exam.status,
            kind: exam.kind,
            batchId: null,
            batchIds: [],
          },
        ],
      };
    const items = request.params?.kind && request.params.kind !== exam.kind ? [] : [structuredClone(summary())];
    return { data: { items, total: items.length, page: 1 } };
  },
  endpoints: () => ({}),
});
load("src/redux/features/dashboard/mcq-exams/mcqExamsSlice.ts", {
  "@/lib/dashboard/mcq-exams": rules,
  "@/redux/api/apiSlice": { apiSlice: api },
});
const store = configureStore({
  reducer: { api: api.reducer },
  middleware: (getDefault) => getDefault().concat(api.middleware),
});
const listArg = { page: 1, kind: "practice", sort: "recent" };
const selectList = () => api.endpoints.getMcqExams.select(listArg)(store.getState()).data;
const selectExam = () => api.endpoints.getMcqExam.select("exam")(store.getState()).data;
const selectOptions = () => api.endpoints.getMcqQuizOptions.select()(store.getState()).data;
(async () => {
  await Promise.all([
    store.dispatch(api.endpoints.getMcqExams.initiate(listArg)),
    store.dispatch(api.endpoints.getMcqExam.initiate("exam")),
    store.dispatch(api.endpoints.getMcqQuizOptions.initiate()),
  ]);
  const readsBefore = reads;
  await store.dispatch(api.endpoints.getMcqExams.initiate(listArg));
  assert.equal(reads, readsBefore, "cached tab visit should not fetch again");
  const input = { ...exam, title: "Optimistic" };
  const update = store.dispatch(api.endpoints.saveMcqExam.initiate(input));
  assert.equal(selectExam().title, "Optimistic");
  assert.equal(selectList().items[0].title, "Optimistic");
  assert.equal(selectOptions()[0].title, "Optimistic");
  finish({ error: { status: 500, data: { error: "failed" } } });
  await update;
  assert.equal(selectExam().title, "Before");
  assert.equal(selectList().items[0].title, "Before");
  assert.equal(selectOptions()[0].title, "Before");
  await new Promise((resolve) => setTimeout(resolve, 20));
  const create = store.dispatch(
    api.endpoints.saveMcqExam.initiate({ title: "New", status: "draft", kind: "practice", maxAttempts: 3, questions }),
  );
  assert.equal(selectList().items[0].title, "New");
  assert.equal(selectList().items[0].pending, true);
  finish({ error: { status: 500, data: { error: "failed" } } });
  await create;
  assert.equal(
    selectList().items.some((item) => item.title === "New"),
    false,
  );
  await new Promise((resolve) => setTimeout(resolve, 20));
  const assign = store.dispatch(api.endpoints.assignMcqExam.initiate({ id: "exam", batchId: "batch", action: "add" }));
  assert.deepEqual(selectOptions()[0].batchIds, ["batch"]);
  assert.deepEqual(selectExam().batchIds, ["batch"]);
  finish({ error: { status: 500, data: { error: "failed" } } });
  await assign;
  assert.deepEqual(selectOptions()[0].batchIds, []);
  assert.deepEqual(selectExam().batchIds, []);
  await new Promise((resolve) => setTimeout(resolve, 20));
  const remove = store.dispatch(api.endpoints.deleteMcqExam.initiate("exam"));
  assert.equal(selectList().items.length, 0);
  assert.equal(selectOptions().length, 0);
  finish({ error: { status: 500, data: { error: "failed" } } });
  await remove;
  assert.equal(selectList().items[0].title, "Before");
  assert.equal(selectOptions()[0].title, "Before");
  await new Promise((resolve) => setTimeout(resolve, 20));
  const successful = store.dispatch(api.endpoints.saveMcqExam.initiate(input));
  assert.equal(selectList().items[0].title, "Optimistic");
  exam = { ...exam, title: "Optimistic" };
  finish({ data: exam });
  await successful;
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.equal(selectList().items[0].title, "Optimistic");
  const destination = { ...listArg, kind: "workbook" };
  const selectDestination = () => api.endpoints.getMcqExams.select(destination)(store.getState()).data;
  await store.dispatch(api.endpoints.getMcqExams.initiate(destination));
  assert.equal(selectDestination().total, 0);
  const move = store.dispatch(api.endpoints.moveMcqExam.initiate({ id: exam.id, from: exam.kind, to: "workbook" }));
  assert.equal(selectList().total, 1);
  exam = { ...exam, kind: "workbook" };
  finish({ data: { id: exam.id, kind: exam.kind } });
  await move.unwrap();
  await Promise.all(store.dispatch(api.util.getRunningQueriesThunk()));
  assert.equal(selectList().total, 0);
  assert.equal(selectDestination().items[0].id, exam.id);
  assert.equal(selectExam().kind, "workbook");
  assert.equal(selectOptions()[0].kind, "workbook");
  console.log("PASS moving an assessment refreshes both libraries, the editor and batch options");
  console.log(
    "PASS RTK Query reuses cached data, applies optimistic edits, creates, assignments and deletes, and reconciles success or failure",
  );
  store.dispatch(api.util.resetApiState());
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
  store.dispatch(api.util.resetApiState());
});
