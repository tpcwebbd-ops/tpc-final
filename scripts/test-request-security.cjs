/*
|-----------------------------------------
| Dashboard request security regression tests
|-----------------------------------------
*/
const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");
const moduleBox = { exports: {} };
const source = ts.transpileModule(fs.readFileSync("src/app/api/lib/request-security.ts", "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
new Function("require", "module", "exports", source)((name) => {
  if (name === "@/app/api/lib/canonical-app-url") return { getCanonicalAppUrl: () => new URL("https://example.test") };
  throw new Error(`Unexpected dependency ${name}`);
}, moduleBox, moduleBox.exports);
const { validateCookieApiWrite: validate } = moduleBox.exports;
function request(path, method, contentType, origin = "https://example.test", site = "same-origin") {
  return new Request(`https://example.test${path}`, { method, headers: { "content-type": contentType, origin, "sec-fetch-site": site }, body: "test" });
}
const classes = "/api/dashboard/mcq/v1/classes";
assert.equal(validate(request(classes, "POST", "multipart/form-data; boundary=abc")), null);
assert.equal(validate(request(classes, "POST", "application/json")), null);
assert.equal(validate(request(classes, "POST", "multipart/form-data; boundary=abc", "https://other.test")).status, 403);
assert.equal(validate(request(classes, "POST", "multipart/form-data; boundary=abc", "https://example.test", "cross-site")).status, 403);
assert.equal(validate(request(classes, "POST", "text/plain")).status, 415);
assert.equal(validate(request(classes, "PATCH", "multipart/form-data; boundary=abc")).status, 415);
assert.equal(validate(request("/api/dashboard/practice-quiz/v1", "POST", "multipart/form-data; boundary=abc")).status, 415);
assert.equal(validate(request("/api/dashboard/media/v1/imagebb", "POST", "application/json")).status, 415);
assert.equal(validate(request("/api/dashboard/media/v1/imagebb", "POST", "multipart/form-data; boundary=abc")), null);
console.log("PASS class PDF uploads preserve dashboard origin and content-type protections");
