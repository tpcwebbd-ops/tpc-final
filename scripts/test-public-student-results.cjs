/* Public student result API checks with isolated service and limiter mocks. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");

function load(file, imports) {
  const module = { exports: {} };
  const code = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  new Function("require", "module", "exports", code)((id) => imports[id] ?? require(id), module, module.exports);
  return module.exports;
}

class McqExamError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
let requests = 0;
let reads = 0;
const route = load("src/app/api/result/student/v1/route.ts", {
  "@/app/api/lib/api-rate-limit": {
    rateLimitDistributed: async (_request, scope, limit, window) => {
      assert.equal(scope, "public-student-result");
      assert.equal(limit, 5);
      assert.equal(window, 60_000);
      return ++requests > limit ? Response.json({ error: "Too many requests" }, { status: 429, headers: { "Retry-After": "60" } }) : null;
    },
  },
  "@/lib/dashboard/mcq-exams": { McqExamError },
  "@/lib/services/mcq-exams": {
    getMcqStudentReport: async (mobile) => { reads++; return { mobile, name: "Student", results: [] }; },
    getMcqStudentBatches: async () => [],
    mcqExamResult: async () => { reads++; return { id: "attempt", mobile: "01712345678", questions: [] }; },
  },
});
const post = (body) => route.POST(new Request("http://localhost/api/result/student/v1", {
  method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
}));

(async () => {
  const Search = load("src/app/result/student/student-result-search.tsx", {
    "@base-ui/react/dialog": { Dialog: { Root: () => null } },
    "@/components/mcq/McqResultView": { default: () => null },
    "@/components/ui/loading-state": { LoadingState: () => null },
    "@/lib/dashboard/mcq-exams": {},
  }).default;
  const html = renderToStaticMarkup(React.createElement(Search));
  assert.match(html, /placeholder="017\.\.\.\.\.\.\.\."/);
  assert.match(html, /type="tel"/);
  assert.match(html, /Current student or parent mobile number/);
  assert.match(html, /Search<\/button>/);
  assert.doesNotMatch(html, /View result|Attempt 1/);
  const quiz = (id, participation) => ({ id, title: id, kind: "practice", status: "running", participation, url: `/mcq/${id}?batch=001` });
  const report = {
    mobile: "01712345678", name: "Student Name",
    batches: [{ id: "batch", title: "Batch One", quizzes: [quiz("Completed Quiz", "completed"), quiz("Pending Quiz", "not-started"), quiz("Started Quiz", "in-progress")] }],
    results: [{ id: "result", examId: "Completed Quiz", batchId: "batch", examTitle: "Completed Quiz", batchTitle: "Batch One", kind: "practice", attemptNumber: 1, submittedAt: "2026-01-01", totalTimeMs: 1000, score: 1, totalMarks: 2 }],
  };
  const states = ["01712345678", report, null, null, "", "", false, false, 0, false];
  const RenderResults = load("src/app/result/student/student-result-search.tsx", {
    react: { ...React, useState: () => [states.shift(), () => {}], useRef: () => ({ current: 0 }), useEffect: () => {} },
    "@base-ui/react/dialog": { Dialog: { Root: () => null } },
    "@/components/mcq/McqResultView": { default: () => null },
    "@/components/ui/loading-state": { LoadingState: () => null },
    "@/lib/dashboard/mcq-exams": load("src/lib/dashboard/mcq-exams.ts", {}),
  }).default;
  const resultsHtml = renderToStaticMarkup(React.createElement(RenderResults));
  assert.ok(resultsHtml.indexOf("Quiz summary") < resultsHtml.indexOf("Completed results"));
  assert.ok(resultsHtml.indexOf("Completed results") < resultsHtml.indexOf('aria-label="In progress"'));
  assert.ok(resultsHtml.indexOf('aria-label="In progress"') < resultsHtml.indexOf('aria-label="Not attended"'));
  assert.match(resultsHtml, /Student Name/);
  assert.match(resultsHtml, /Search Again/);
  assert.doesNotMatch(resultsHtml, /Student results/);
  assert.doesNotMatch(resultsHtml, /id="student-mobile"/);
  assert.match(resultsHtml, /Pending Quiz/);
  assert.match(resultsHtml, /Participate again/);
  const openStates = ["", report, null, null, "", "", false, false, 0, true];
  const wrapper = ({ children }) => React.createElement("div", null, children);
  const SearchModal = load("src/app/result/student/student-result-search.tsx", {
    react: { ...React, useState: () => [openStates.shift(), () => {}], useRef: () => ({ current: 0 }), useEffect: () => {} },
    "@base-ui/react/dialog": { Dialog: { Root: ({ open, children }) => open ? React.createElement("div", { role: "dialog" }, children) : null, Portal: wrapper, Backdrop: wrapper, Popup: wrapper, Title: wrapper, Description: wrapper, Close: wrapper } },
    "@/components/mcq/McqResultView": { default: () => null },
    "@/components/ui/loading-state": { LoadingState: () => null },
    "@/lib/dashboard/mcq-exams": load("src/lib/dashboard/mcq-exams.ts", {}),
  }).default;
  const modalHtml = renderToStaticMarkup(React.createElement(SearchModal));
  assert.match(modalHtml, /role="dialog"/);
  assert.match(modalHtml, /Enter an 11-digit mobile number/);
  assert.match(modalHtml, /id="student-mobile"/);
  for (const mobile of ["", "0171234567", "017123456789", "0171234567a", 1712345678]) {
    const response = await post({ mobile });
    assert.equal(response.status, 400);
    assert.equal(response.headers.get("cache-control"), "private, no-store");
  }
  assert.equal(reads, 0);
  requests = 0;
  let response = await post({ mobile: "01712345678" });
  assert.equal(response.status, 200);
  assert.equal((await response.json()).mobile, "01712345678");
  response = await post({ mobile: "01812345678", examId: "exam", attemptId: "attempt" });
  assert.equal(response.status, 404);
  response = await post({ mobile: "01712345678", examId: "exam", attemptId: "attempt" });
  assert.equal(response.status, 200);
  response = await post({ mobile: "01712345678", examId: "exam" });
  assert.equal(response.status, 400);
  while (requests < 5) assert.equal((await post({ mobile: "01712345678" })).status, 200);
  const previousReads = reads;
  response = await post({ mobile: "01712345678", examId: "exam", attemptId: "attempt" });
  assert.equal(response.status, 429);
  assert.equal(response.headers.get("retry-after"), "60");
  assert.equal(reads, previousReads);
  const limiter = load("src/app/api/lib/api-rate-limit.ts", {
    "@/app/api/lib/redis": { incrementCounter: async () => null },
  });
  const actual = load("src/app/api/result/student/v1/route.ts", {
    "@/app/api/lib/api-rate-limit": limiter,
    "@/lib/dashboard/mcq-exams": { McqExamError },
    "@/lib/services/mcq-exams": { getMcqStudentReport: async () => ({ results: [] }), getMcqStudentBatches: async () => [], mcqExamResult: async () => ({}) },
  });
  for (let i = 0; i < 6; i++) {
    const request = new Request("http://localhost/api/result/student/v1", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ mobile: "01712345678" }),
    });
    assert.equal((await actual.POST(request)).status, i < 5 ? 200 : 429);
  }
  console.log("PASS public result validation, ownership, no-store and shared lookup/detail rate limit");
})().catch((error) => { console.error(error); process.exitCode = 1; });
