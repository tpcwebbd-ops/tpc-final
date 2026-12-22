/* Regression checks for the My Class catalogue. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const ts = require("typescript");
function load(file, imports) {
  const target = { exports: {} };
  const code = ts.transpileModule(fs.readFileSync(file, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText;
  new Function("require", "module", "exports", code)((name) => Object.hasOwn(imports, name) ? imports[name] : require(name), target, target.exports);
  return target.exports;
}
const courses = [
  { id: "one", title: "Batch one", courseTitle: "English", description: "Course description", duration: "Three months", batchSize: "10", fee: 1000, imageUrl: "/images/course.png", startDate: null, endDate: null, status: "none" },
  { id: "two", title: "Batch two", courseTitle: null, description: null, duration: null, batchSize: null, fee: null, imageUrl: null, startDate: null, endDate: null, status: "pending" },
  { id: "three", title: "Batch three", courseTitle: null, description: null, duration: null, batchSize: null, fee: null, imageUrl: null, startDate: null, endDate: null, status: "approved" },
];
const Catalog = load("src/app/dashboard/my-class/class-catalog.tsx", {
  "next/image": { default: ({ fill, unoptimized, ...props }) => React.createElement("img", props) },
  "next/link": { default: (props) => React.createElement("a", props) },
  "@/components/mcq/CourseDetails": { default: ({ children }) => React.createElement("div", null, "Details", children) },
  "./all-class/enrollment-button": { default: ({ status }) => React.createElement("button", null, status === "approved" ? "Enrolled" : status === "pending" ? "Request pending" : "Request enrollment") },
}).default;
let allowed = true, calls = 0;
const Page = load("src/app/dashboard/my-class/page.tsx", {
  "next/headers": { headers: async () => new Headers() },
  "next/navigation": { redirect: () => { throw new Error("redirect"); } },
  "next/link": { default: (props) => React.createElement("a", props) },
  "@/app/api/lib/auth": { auth: { api: { getSession: async () => ({ user: { id: "student", name: "A Student", email: "student@example.test" } }) } } },
  "@/app/api/lib/dashboard-authorization": { authorizeDashboardRequest: async () => ({ allowed }) },
  "@/lib/dashboard/mcq-exams": { MCQ_KINDS: [], MCQ_TYPES: {} },
  "@/lib/services/enrollment": { courseCatalog: async (id) => { assert.equal(id, "student"); calls++; return courses; } },
  "@/lib/services/student-classes": { linkedStudentClasses: async () => null },
  "./class-catalog": { default: Catalog },
}).default;
const EnrolledPage = load("src/app/dashboard/my-class/my-class/page.tsx", {
  "next/image": { default: ({ fill, unoptimized, ...props }) => React.createElement("img", props) },
  "next/link": { default: (props) => React.createElement("a", props) },
  "next/headers": { headers: async () => new Headers() },
  "next/navigation": { redirect: () => { throw new Error("redirect"); } },
  "@/app/api/lib/auth": { auth: { api: { getSession: async () => ({ user: { id: "student" } }) } } },
  "@/app/api/lib/dashboard-authorization": { authorizeDashboardRequest: async () => ({ allowed }) },
  "@/lib/dashboard/mcq-exams": { MCQ_KINDS: ["practice"], MCQ_TYPES: { practice: { title: "Practice Quiz" } } },
  "@/lib/services/enrollment": { courseCatalog: async () => courses },
  "@/lib/services/student-classes": { linkedStudentClasses: async () => ({ batches: [{ id: "three", title: "Batch three", quizzes: [{ id: "q", title: "My quiz", kind: "practice", url: "/quiz", status: "open", participation: "completed" }], classes: [{ id: "c", title: "Lesson", classDate: "2026-12-22", videoUrl: "https://example.com/video", pdfs: [{ id: "p", name: "notes.pdf" }] }] }] }) },
}).default;
(async () => {
  const html = renderToStaticMarkup(await Page());
  assert.ok(html.indexOf("Student information") < html.indexOf("All classes"));
  assert.ok(html.includes("Batch one") && html.includes("Batch two") && html.includes("Batch three"));
  assert.ok(html.includes("Request enrollment") && html.includes("Request pending") && html.includes("Enrolled"));
  assert.ok(html.includes("/images/course.png"));
  assert.ok(!html.includes("Classes &amp; PDFs"));
  assert.equal((html.match(/href="\/dashboard\/my-class\/my-class"/g) || []).length, 1);
  const enrolled = renderToStaticMarkup(React.createElement(Catalog, { courses: [courses[2]] }));
  assert.match(enrolled, /href="\/dashboard\/my-class\/my-class"/);
  const notEnrolled = renderToStaticMarkup(React.createElement(Catalog, { courses: courses.slice(0, 2) }));
  assert.doesNotMatch(notEnrolled, /href="\/dashboard\/my-class\/my-class"/);
  assert.match(renderToStaticMarkup(React.createElement(Catalog, { courses: [] })), /No batches available yet/);
  const myClasses = renderToStaticMarkup(await EnrolledPage());
  assert.match(myClasses, /Batch three/);
  assert.doesNotMatch(myClasses, /Batch one|Batch two|Student information|All classes/);
  assert.match(myClasses, /My quiz/);
  assert.match(myClasses, /Tuesday/);
  assert.match(myClasses, /Watch video/);
  assert.match(myClasses, /notes.pdf/);
  assert.match(myClasses, /download=1/);
  allowed = false;
  assert.match(renderToStaticMarkup(await Page()), /Access denied/);
  assert.equal(calls, 1);
  console.log("PASS catalogue placement, batch data, enrollment states and access control");
})().catch((error) => { console.error(error); process.exitCode = 1; });
