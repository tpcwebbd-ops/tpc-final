/*
|-----------------------------------------
| Dashboard authorization regression tests, without live database writes
| @author: Codex
|-----------------------------------------
*/
const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");

function load(file, imports = {}) {
  const module = { exports: {} };
  const compiled = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  new Function("require", "module", "exports", compiled)(
    (name) => (Object.hasOwn(imports, name) ? imports[name] : require(name)),
    module,
    module.exports,
  );
  return module.exports;
}
const retiredRoutes = load("src/lib/dashboard/retired-routes.ts");
const quizSidebar = load("src/lib/dashboard/quiz-sidebar.ts", {
  "@/lib/dashboard/mcq-exams": load("src/lib/dashboard/mcq-exams.ts"),
});
const permissions = load("src/lib/dashboard/permissions.ts", { "@/lib/dashboard/retired-routes": retiredRoutes });
const leads = load("src/lib/dashboard/leads.ts", { "./permissions": permissions });
const rows = [
  { id: "admin", url: "/dashboard/admin", parentId: null },
  { id: "role", url: "/dashboard/admin/role", parentId: "admin" },
  { id: "media", url: "/dashboard/media", parentId: null },
  { id: "practicequiz", url: "/dashboard/assessment", parentId: null },
  { id: "profile", url: "/dashboard/profile", parentId: null },
  { id: "leads", url: "/dashboard/leads", parentId: null },
  { id: "customers", url: "/dashboard/leads/customers", parentId: "leads" },
  { id: "developer", url: "/dashboard/developer", parentId: null },
  { id: "sidebar", url: "/dashboard/developer/sidebar", parentId: "developer" },
];
let role, access;
const collection = (records) => ({
  findOne: async (query) =>
    records().find((row) =>
      Object.entries(query).every(([key, value]) =>
        value instanceof RegExp ? value.test(row[key]) : row[key] === value,
      ),
    ) ?? null,
  find: () => ({ toArray: async () => records() }),
  insertOne: async () => {
    throw new Error("Unexpected database write");
  },
  updateOne: async () => {
    throw new Error("Unexpected database write");
  },
});
const auth = load("src/app/api/lib/dashboard-authorization.ts", {
  "@/lib/dashboard/quiz-sidebar": quizSidebar,
  "@/lib/dashboard/retired-routes": retiredRoutes,
  "@/app/api/lib/redis": { invalidateDashboardCache: async () => {}, redisKeys: {} },
  "@/lib/dashboard/leads": leads,
  "@/lib/dashboard/permissions": permissions,
  "@/lib/models/auth": {
    accessesCollection: () => collection(() => (access ? [access] : [])),
    rolesCollection: () => collection(() => (role ? [role] : [])),
    sidebarsCollection: () => collection(() => rows),
  },
});
const session = { user: { id: "synthetic", email: "qa@example.test" } };
let signedIn = session;
const sidebarCache = new Map();
const sidebarService = load("src/lib/services/sidebars.ts", {
  "@/lib/dashboard/quiz-sidebar": quizSidebar,
  "server-only": {},
  "@/app/api/lib/redis": {
    getCache: async (key) => sidebarCache.get(key),
    setCache: async (key, value) => sidebarCache.set(key, value),
    redisKeys: { sidebars: "sidebars" },
  },
  "@/lib/dashboard/retired-routes": retiredRoutes,
  "@/lib/models/auth": {
    findSidebars: async () => rows.map((row, index) => ({ name: row.id, ...row, icon: "Home", position: index })),
  },
});
const sidebarRoute = load("src/app/api/dashboard/sidebars/v1/route.ts", {
  "@/app/api/lib/api-rate-limit": { rateLimitDistributed: async () => null },
  "@/app/api/lib/auth": { auth: { api: { getSession: async () => signedIn } } },
  "@/app/api/lib/dashboard-authorization": auth,
  "@/lib/dashboard/permissions": permissions,
  "@/lib/services/sidebars": sidebarService,
});
const navigation = (scope = "") =>
  sidebarRoute.GET(new Request(`https://example.test/api/dashboard/sidebars/v1${scope}`));
const sidebarIds = (body) => body.items.map((item) => item.id).sort();
const full = permissions.fullDashboardPermission;
let passed = 0;
async function check(name, run) {
  await run();
  passed++;
  console.log(`PASS ${name}`);
}
function assign(flag, name, grants = {}) {
  process.env.AuthorizationEnable = flag;
  role = { id: "r", name, permissions: grants };
  access = { id: "a", email: session.user.email, roleId: "r", roleName: name, blocked: false };
}

(async () => {
  await check("disabled mode retains the assigned role and permits every CRUD operation", async () => {
    assign("false", "Developer");
    assert.equal((await auth.getDashboardAccessState(session)).roleName, "Developer");
    for (const method of ["GET", "POST", "PATCH", "DELETE"]) {
      assert.equal((await auth.authorizeDashboardRequest(session, "/api/dashboard/media/v1", method)).allowed, true);
      assert.equal((await auth.authorizeDashboardRequest(session, "/dashboard/leads/customers", method)).allowed, true);
    }
  });
  await check("disabled mode needs no role or assignment, while blocked accounts remain denied", async () => {
    assign("false", "Client");
    access = null;
    role = null;
    assert.equal((await auth.getLeadsActor(session)).bypassed, true);
    assert.equal((await auth.authorizeDashboardRequest(session, "/dashboard", "GET")).allowed, true);
    assign("false", "Developer");
    access.blocked = true;
    assert.equal((await auth.authorizeDashboardRequest(session, "/dashboard", "GET")).allowed, false);
  });
  await check("enabled Admin and Developer require configured Leads CRUD grants", async () => {
    for (const name of ["Admin", "Developer"]) {
      assign("true", name);
      assert.equal((await auth.authorizeDashboardRequest(session, "/dashboard/leads", "GET")).allowed, false);
      assign("true", name, { customers: full });
      assert.equal((await auth.authorizeDashboardRequest(session, "/dashboard/leads/customers", "GET")).allowed, true);
      assert.equal((await auth.getLeadsActor(session)).permissions.customers.delete, true);
    }
  });
  await check("a child area can explicitly restrict grants on the Leads parent", async () => {
    assign("true", "Admin", { leads: full, customers: { ...full, create: false } });
    assert.equal((await auth.getLeadsActor(session)).permissions.customers.create, false);
    assert.equal((await auth.getLeadsActor(session)).permissions.customers.read, true);
  });
  await check("create-only pages and parent navigation do not grant read API access", async () => {
    assign("true", "Editor", {
      media: { ...permissions.emptyDashboardPermission, create: true },
      role: { ...permissions.emptyDashboardPermission, read: true },
    });
    assert.equal((await auth.authorizeDashboardRequest(session, "/dashboard/media", "GET")).allowed, true);
    assert.equal((await auth.authorizeDashboardRequest(session, "/api/dashboard/media/v1", "GET")).allowed, false);
    assert.equal((await auth.authorizeDashboardRequest(session, "/api/dashboard/media/v1", "POST")).allowed, true);
    assert.equal((await auth.authorizeDashboardRequest(session, "/dashboard/admin", "GET")).allowed, true);
    assert.equal((await auth.authorizeDashboardRequest(session, "/api/dashboard/access/v1", "GET")).allowed, false);
  });
  await check("Profile sections inherit profile access and keep update permissions separate", async () => {
    for (const allowed of [false, true]) {
      assign("true", "Student", { profile: { read: allowed } });
      for (const section of ["contact", "personal-info", "billing-and-report", "password"]) {
        assert.equal((await auth.authorizeDashboardRequest(session, `/dashboard/profile/${section}`, "GET")).allowed, allowed);
      }
      assert.equal((await auth.authorizeDashboardRequest(session, "/api/dashboard/profile/v1", "GET")).allowed, allowed);
      assert.equal((await auth.authorizeDashboardRequest(session, "/api/dashboard/profile/v1", "PATCH")).allowed, false);
    }
    assign("true", "Student", { profile: { read: true, update: true } });
    assert.equal((await auth.authorizeDashboardRequest(session, "/api/dashboard/profile/v1", "PATCH")).allowed, true);
  });
  await check("Billing is Admin-only and available before the sidebar import", async () => {
    const page = "/dashboard/billing-and-report";
    const api = "/api/dashboard/billing-and-report/v1";
    assert.equal(auth.isKnownDashboardApiResource(api), true);
    for (const flag of ["true", "false"]) {
      assign(flag, "Admin");
      assert.equal((await auth.authorizeDashboardRequest(session, page, "GET")).allowed, true);
      for (const method of ["GET", "POST", "PATCH"]) {
        assert.equal((await auth.authorizeDashboardRequest(session, api, method)).allowed, true);
      }
      assert.equal((await auth.authorizeDashboardRequest(session, api, "DELETE")).allowed, false);
      assert.equal((await (await navigation()).json()).items.filter((item) => item.url === page).length, 1);
      access.blocked = true;
      assert.equal((await auth.authorizeDashboardRequest(session, api, "GET")).allowed, false);
      rows.push({ id: "billing", url: page, parentId: null });
      sidebarCache.clear();
      try {
        assign(flag, "Admin", { billing: { read: true, create: true, update: false } });
        assert.deepEqual(sidebarIds(await (await navigation()).json()), ["billing"]);
        assert.equal((await auth.authorizeDashboardRequest(session, api, "PATCH")).allowed, false);
        assert.equal((await auth.authorizeDashboardRequest(session, api, "DELETE")).allowed, false);
        assign(flag, "Admin", { billing: full });
        for (const method of ["GET", "POST", "PATCH", "DELETE"]) {
          assert.equal((await auth.authorizeDashboardRequest(session, api, method)).allowed, true);
        }
        for (const name of ["Student", "Councilor", "Developer"]) {
          assign(flag, name, { billing: full, practicequiz: full, profile: full });
          assert.equal((await auth.authorizeDashboardRequest(session, page, "GET")).allowed, false);
          assert.equal(sidebarIds(await (await navigation()).json()).includes("billing"), false);
          for (const method of ["GET", "POST", "PATCH", "DELETE"]) {
            assert.equal((await auth.authorizeDashboardRequest(session, api, method)).allowed, false);
          }
        }
      } finally {
        rows.pop();
        sidebarCache.clear();
      }
    }
  });
  await check("student billing API enforces each real admin permission and rejects other roles", async () => {
    let reads = 0, writes = 0;
    class BillingError extends Error {}
    const route = load("src/app/api/dashboard/billing-and-report/v1/students/route.ts", {
      "@/app/api/lib/auth": { auth: { api: { getSession: async () => signedIn } } },
      "@/app/api/lib/dashboard-authorization": auth,
      "@/lib/services/billing": { BillingError },
      "@/lib/services/student-billing": { listStudentBills: async () => { reads++; return []; }, mutateStudentBill: async () => { writes++; return {}; } },
    });
    const request = (method) => new Request("https://example.test/api/dashboard/billing-and-report/v1/students", { method, ...(method === "GET" ? {} : { body: "{}" }) });
    signedIn = null;
    for (const method of ["GET", "POST", "PATCH", "DELETE"]) assert.equal((await route[method](request(method))).status, 401);
    signedIn = session;
    rows.push({ id: "billing", url: "/dashboard/billing-and-report", parentId: null });
    try {
      for (const roleName of ["Student", "Developer", "Editor"]) {
        assign("true", roleName, { billing: full, profile: full });
        for (const method of ["GET", "POST", "PATCH", "DELETE"]) assert.equal((await route[method](request(method))).status, 403);
      }
      assign("true", "Admin", { billing: { read: true, create: true, update: false, delete: false } });
      assert.equal((await route.GET(request("GET"))).status, 200);
      assert.equal((await route.POST(request("POST"))).status, 200);
      assert.equal((await route.PATCH(request("PATCH"))).status, 403);
      assert.equal((await route.DELETE(request("DELETE"))).status, 403);
      assign("true", "Admin", { billing: full });
      for (const method of ["GET", "POST", "PATCH", "DELETE"]) assert.equal((await route[method](request(method))).status, 200);
      assert.equal(reads, 2); assert.equal(writes, 4);
    } finally { rows.pop(); signedIn = session; }
  });
  await check("class PDF API enforces assessment CRUD permission at the handler", async () => {
    const mcqAccess = load("src/app/api/lib/mcq-exam-access.ts", {
      "@/app/api/lib/api-rate-limit": { rateLimitDistributed: async () => null },
      "@/app/api/lib/auth": { auth: { api: { getSession: async () => signedIn } } },
      "@/app/api/lib/dashboard-authorization": auth,
      "@/lib/dashboard/mcq-exams": load("src/lib/dashboard/mcq-exams.ts"),
    });
    const route = load("src/app/api/dashboard/mcq/v1/classes/route.ts", {
      "@/app/api/lib/mcq-exam-access": mcqAccess,
      "@/lib/dashboard/mcq-exams": load("src/lib/dashboard/mcq-exams.ts"),
      "@/lib/services/mcq-class-files": { listBatchClasses: async () => [], createBatchClass: async () => ({}), renameBatchClass: async () => {}, removeBatchClass: async () => {} },
    });
    const request = (method) => new Request("https://example.test/api/dashboard/mcq/v1/classes?batchId=example", { method, ...(method === "GET" ? {} : { headers: { "content-type": "application/json" }, body: JSON.stringify({ batchId: "example", classId: "class", title: "Class" }) }) });
    signedIn = null;
    for (const method of ["GET", "POST", "PATCH", "DELETE"]) assert.equal((await route[method](request(method))).status, 401);
    signedIn = session;
    assign("true", "Student", { profile: full });
    for (const method of ["GET", "POST", "PATCH", "DELETE"]) assert.equal((await route[method](request(method))).status, 403);
    assign("true", "Editor", { practicequiz: { read: true, create: false, update: false, delete: false } });
    assert.equal((await route.GET(request("GET"))).status, 200);
    for (const method of ["POST", "PATCH", "DELETE"]) assert.equal((await route[method](request(method))).status, 403);
    assign("true", "Editor", { practicequiz: full });
    for (const method of ["GET", "POST", "PATCH", "DELETE"]) assert.ok((await route[method](request(method))).status < 300);
  });
  await check("Quiz has independent page and API permissions", async () => {
    assign("true", "Editor", { media: full });
    assert.equal((await auth.authorizeDashboardRequest(session, "/dashboard/assessment", "GET")).allowed, false);
    for (const method of ["GET", "POST", "PATCH", "DELETE"]) {
      assert.equal((await auth.authorizeDashboardRequest(session, "/api/dashboard/practice-quiz/v1", method)).allowed, false);
    }
    for (const route of ["summary", "batch", "request", "practice-quiz", "monthly-test", "word-book", "result", "students", "settings"]) {
      assert.equal((await auth.authorizeDashboardRequest(session, `/dashboard/assessment/${route}`, "GET")).allowed, false);
    }
    assign("true", "Editor", { practicequiz: { ...permissions.emptyDashboardPermission, read: true, create: true } });
    assert.equal((await auth.authorizeDashboardRequest(session, "/dashboard/assessment", "GET")).allowed, true);
    for (const route of ["summary", "batch", "request", "practice-quiz", "monthly-test", "word-book", "result", "students", "settings"]) {
      assert.equal((await auth.authorizeDashboardRequest(session, `/dashboard/assessment/${route}`, "GET")).allowed, true);
    }
    for (const resource of ["practice-quiz", "mcq"]) {
      for (const [method, expected] of [["GET", true], ["POST", true], ["PATCH", false], ["DELETE", false]]) {
        assert.equal((await auth.authorizeDashboardRequest(session, `/api/dashboard/${resource}/v1`, method)).allowed, expected);
      }
    }
  });
  await check("saved summary links use the corrected URL and label", async () => {
    for (const url of ["/dashboard/practice-quiz/summery", "/dashboard/quiz/summery", "/dashboard/assessment/summery"]) {
      assert.deepEqual(quizSidebar.normalizeQuizSidebar({ id: "s", name: "Summery", url }), {
        id: "s", name: "Summary", url: "/dashboard/assessment/summary",
      });
    }
  });
  await check("saved Practice Quiz navigation retains its ID and permissions under Quiz", async () => {
    const index = rows.findIndex((row) => row.id === "practicequiz");
    const original = rows[index];
    rows[index] = { ...original, name: "Practice Quiz", url: "/dashboard/practice-quiz" };
    sidebarCache.clear();
    try {
      assign("true", "Editor", { practicequiz: { read: true } });
      const { items, access } = await (await navigation()).json();
      assert.deepEqual(items.map(({ id, name, url }) => [id, name, url]), [["practicequiz", "Quiz", "/dashboard/assessment"]]);
      assert.equal(permissions.dashboardCan(access, "/dashboard/assessment/result", "read"), true);
      assert.equal(permissions.dashboardCan(access, "/dashboard/assessment/result", "delete"), false);
      assert.equal((await auth.authorizeDashboardRequest(session, "/api/dashboard/practice-quiz/v1", "GET")).allowed, true);
    } finally {
      rows[index] = original;
      sidebarCache.clear();
    }
  });
  await check("saved Quiz grants retain IDs and access across renamed routes", async () => {
    const index = rows.findIndex((row) => row.id === "practicequiz");
    const original = rows[index];
    try {
      for (const oldHome of ["/dashboard/quiz", "/dashboard/practice-quiz"]) {
        rows[index] = { ...original, name: "Quiz", url: oldHome };
        sidebarCache.clear();
        assign("true", "Editor", { practicequiz: { read: true } });
        const { items, access } = await (await navigation()).json();
        assert.equal(items[0].id, "practicequiz");
        assert.equal(items[0].url, "/dashboard/assessment");
        for (const section of ["summary", "batch", "request", "practice-quiz", "monthly-test", "word-book", "result", "students", "settings"]) {
          assert.equal((await auth.authorizeDashboardRequest(session, `/dashboard/assessment/${section}`, "GET")).allowed, true);
          assert.equal(permissions.dashboardCan(access, `/dashboard/assessment/${section}`, "delete"), false);
          assert.equal(quizSidebar.normalizeQuizSidebar({ id: section, url: `${oldHome}/${section}` }).url, `/dashboard/assessment/${section}`);
        }
        for (const resource of ["mcq", "practice-quiz"]) {
          assert.equal((await auth.authorizeDashboardRequest(session, `/api/dashboard/${resource}/v1`, "GET")).allowed, true);
          assert.equal((await auth.authorizeDashboardRequest(session, `/api/dashboard/${resource}/v1`, "DELETE")).allowed, false);
        }
      }
      assert.equal(quizSidebar.normalizeQuizSidebar({ url: "/dashboard/quiz-other" }).url, "/dashboard/quiz-other");
      assert.equal(quizSidebar.normalizeQuizSidebar({ url: "/dashboard/practice-quiz/results" }).url, "/dashboard/assessment/result");
      assert.equal(quizSidebar.normalizeQuizSidebar({ url: "/dashboard/practice-quiz/workbook-quiz" }).url, "/dashboard/assessment/word-book");
    } finally {
      rows[index] = original;
      sidebarCache.clear();
    }
  });
  await check("retired course and student routes stay unavailable with old sidebar grants", async () => {
    const retired = [
      { id: "courses", url: "/dashboard/course", parentId: null },
      { id: "mycourses", url: "/dashboard/my-course", parentId: null },
      { id: "students", url: "/dashboard/students", parentId: null },
      { id: "child", url: "/dashboard/custom-child", parentId: "courses" },
    ];
    const grants = Object.fromEntries(retired.map(({ id }) => [id, full]));
    rows.push(...retired);
    sidebarCache.clear();
    try {
      for (const flag of ["true", "false"]) {
        assign(flag, "Editor", { ...grants, practicequiz: full });
        const body = await (await navigation()).json();
        assert.deepEqual(sidebarIds(body), ["practicequiz"]);
        assert.equal(permissions.dashboardCanEnter(body.access, "/dashboard/assessment/students"), true);
        for (const path of [
          "/dashboard/course",
          "/dashboard/course/edit",
          "/dashboard/course/mcq",
          "/dashboard/my-course",
          "/dashboard/students",
        ]) {
          assert.equal(permissions.dashboardCanEnter(body.access, path), false);
          assert.equal((await auth.authorizeDashboardRequest(session, path, "GET")).allowed, false);
          assert.equal((await sidebarService.addSidebar({ url: path })).kind, "invalid-route");
        }
        for (const resource of ["students", "courses", "my-course"]) {
          const api = `/api/dashboard/${resource}/v1`;
          assert.equal(auth.isKnownDashboardApiResource(api), false);
          for (const method of ["GET", "POST", "PATCH", "DELETE"]) {
            assert.equal((await auth.authorizeDashboardRequest(session, api, method)).allowed, false);
          }
        }
      }
    } finally {
      rows.splice(-retired.length);
      sidebarCache.clear();
    }
  });
  await check("Councilor cannot manage roles or access even with stale administrative grants", async () => {
    assign("true", "Councilor", { role: full, customers: full });
    assert.equal((await auth.authorizeDashboardRequest(session, "/api/dashboard/roles/v1", "POST")).allowed, false);
    assert.equal((await auth.authorizeDashboardRequest(session, "/dashboard/leads/customers", "GET")).allowed, true);
  });
  await check("missing roles and unrelated roles fail closed in enabled mode", async () => {
    assign("true", "Developer", { leads: full });
    role = null;
    assert.equal((await auth.authorizeDashboardRequest(session, "/dashboard", "GET")).allowed, false);
    assert.equal(await auth.getLeadsActor(session), null);
    assign("true", "Client", { leads: full, customers: full });
    assert.equal((await auth.authorizeDashboardRequest(session, "/dashboard/leads/customers", "GET")).allowed, false);
  });
  await check("only the exact false environment value disables authorization", async () => {
    assign("False", "Developer");
    assert.equal((await auth.authorizeDashboardRequest(session, "/dashboard", "GET")).allowed, false);
    delete process.env.AuthorizationEnable;
    assert.equal((await auth.authorizeDashboardRequest(session, "/dashboard", "GET")).allowed, false);
  });
  await check(
    "custom database roles filter navigation in both authorization modes without exposing siblings",
    async () => {
      for (const flag of ["false", "true"]) {
        assign(flag, "Learning editor", {
          media: { ...permissions.emptyDashboardPermission, create: true },
          role: { ...permissions.emptyDashboardPermission, read: true },
        });
        const response = await navigation();
        assert.equal(response.status, 200);
        assert.equal(response.headers.get("Cache-Control"), "private, no-store");
        const body = await response.json();
        assert.deepEqual(sidebarIds(body), ["admin", "media", "role"]);
        assert.equal(body.roleName, "Learning editor");
        assert.equal(body.navigationAccess.bypassed, false);
        assert.equal(permissions.dashboardCan(body.navigationAccess, "/dashboard/media", "read"), false);
        assert.equal(permissions.dashboardCan(body.access, "/dashboard/media", "read"), flag === "false");
      }
    },
  );
  await check("saved user-role permissions are respected without request-time database writes", async () => {
    for (const flag of ["false", "true"]) {
      assign(flag, "user", { media: full });
      assert.deepEqual(sidebarIds(await (await navigation()).json()), ["media"]);
      assert.deepEqual(role.permissions, { media: full });
    }
  });
  await check("role edits and renames update navigation while the shared sidebar inventory stays cached", async () => {
    assign("true", "Student", { profile: full });
    assert.deepEqual(sidebarIds(await (await navigation()).json()), ["profile"]);
    role.permissions = { media: full };
    role.name = "Media assistant";
    const body = await (await navigation()).json();
    assert.deepEqual(sidebarIds(body), ["media"]);
    assert.equal(body.roleName, "Media assistant");
    assign("true", "Another custom role", { role: full });
    assert.deepEqual(sidebarIds(await (await navigation()).json()), ["admin", "role"]);
  });
  await check("empty, stale, and missing role assignments never expose all sidebar items", async () => {
    for (const flag of ["false", "true"]) {
      assign(flag, "No grants", { "deleted-sidebar-id": full });
      assert.deepEqual(sidebarIds(await (await navigation()).json()), []);
      role = null;
      assert.deepEqual(sidebarIds(await (await navigation()).json()), []);
    }
    assign("false", "Developer", { sidebar: full });
    access = null;
    assert.deepEqual(sidebarIds(await (await navigation()).json()), []);
  });
  await check("full sidebar inventory is isolated from navigation and requires management access", async () => {
    assign("true", "Student", { profile: full });
    assert.equal((await navigation("?scope=all")).status, 403);
    assign("true", "Navigation editor", { sidebar: { ...permissions.emptyDashboardPermission, update: true } });
    const inventory = await navigation("?scope=all");
    assert.equal(inventory.status, 200);
    assert.deepEqual(sidebarIds(await inventory.json()), rows.map((row) => row.id).sort());
    assert.deepEqual(sidebarIds(await (await navigation()).json()), ["developer", "sidebar"]);
    assign("false", "Student", { profile: full });
    assert.equal((await navigation("?scope=all")).status, 200);
    assert.deepEqual(sidebarIds(await (await navigation()).json()), ["profile"]);
  });
  await check("sidebar API rejects anonymous and blocked sessions, including inventory requests", async () => {
    signedIn = null;
    assert.equal((await navigation()).status, 401);
    signedIn = session;
    assign("false", "Developer", { sidebar: full });
    access.blocked = true;
    assert.equal((await navigation()).status, 403);
    assert.equal((await navigation("?scope=all")).status, 403);
  });
  await check(
    "Councilor reads own plus unassigned and writes only own; My Leads stays personal in bypass mode",
    async () => {
      const actor = { email: "qa@example.test", role: "councilor" };
      assert.deepEqual(leads.leadOwnershipFilter(actor, false), { assignedTo: { $in: [actor.email, null] } });
      assert.deepEqual(leads.leadOwnershipFilter(actor, false, true), { assignedTo: actor.email });
      assert.deepEqual(leads.leadOwnershipFilter({ ...actor, bypassed: true }, false, true), {});
      assert.deepEqual(leads.leadOwnershipFilter({ ...actor, bypassed: true }, true), { assignedTo: actor.email });
    },
  );
  await check("My Class requires profile read access and linked PDF access stays within the student batch", async () => {
    assign("true", "Student", {});
    assert.equal((await auth.authorizeDashboardRequest(session, "/dashboard/my-class", "GET")).allowed, false);
    assert.equal((await auth.authorizeDashboardRequest(session, "/api/dashboard/my-class/v1/file", "GET")).allowed, false);
    assign("true", "Student", { profile: { read: true } });
    assert.equal((await auth.authorizeDashboardRequest(session, "/dashboard/my-class", "GET")).allowed, true);
    assert.equal((await auth.authorizeDashboardRequest(session, "/api/dashboard/my-class/v1/file", "GET")).allowed, true);
    let downloads = 0;
    const rules = load("src/lib/dashboard/mcq-exams.ts");
    const service = load("src/lib/services/student-classes.ts", {
      "server-only": {},
      "@/lib/dashboard/mcq-exams": rules,
      "@/lib/models/auth": {},
      "@/lib/models/mcq-exams": { mcqStudentIdsCollection: () => ({ findOne: async ({ _id }) => _id === "123456" ? { name: "Student A", mobile: "01700000000" } : null }) },
      "@/lib/models/student-account-links": { studentAccountLinks: () => ({ findOne: async ({ _id }) => _id === "account-a" ? { studentId: "123456", batchIds: ["own"] } : null }) },
      "@/lib/models/enrollment-requests": { enrollmentRequests: () => ({ find: () => ({ toArray: async () => [] }), findOne: async () => null }) },
      "@/lib/services/mcq-exams": { getEnrolledStudentBatches: async (ids, id) => { assert.equal(id, "123456"); return ids.map((id) => ({ id, quizzes: [] })); } },
      "@/lib/services/mcq-class-files": { listBatchClasses: async () => [], downloadBatchClassPdf: async () => { downloads++; return {}; } },
    });
    assert.equal(await service.linkedStudentClasses("unlinked"), null);
    assert.deepEqual((await service.linkedStudentClasses("account-a")).batches.map((batch) => batch.id), ["own"]);
    await assert.rejects(() => service.linkedStudentPdf("unlinked", "own", "class", "file"), { status: 404 });
    await assert.rejects(() => service.linkedStudentPdf("account-a", "other", "class", "file"), { status: 404 });
    await service.linkedStudentPdf("account-a", "own", "class", "file");
    assert.equal(downloads, 1);
  });
  await check("student account linking requires explicit assessment update permission even in bypass mode", async () => {
    let links = 0;
    const route = load("src/app/api/dashboard/mcq/v1/student-link/route.ts", {
      "@/app/api/lib/auth": { auth: { api: { getSession: async () => signedIn } } },
      "@/app/api/lib/dashboard-authorization": auth,
      "@/lib/dashboard/permissions": permissions,
      "@/app/api/lib/mcq-exam-access": load("src/app/api/lib/mcq-exam-access.ts", { "@/app/api/lib/api-rate-limit": { rateLimitDistributed: async () => null }, "@/app/api/lib/auth": { auth: { api: { getSession: async () => signedIn } } }, "@/app/api/lib/dashboard-authorization": auth, "@/lib/dashboard/mcq-exams": load("src/lib/dashboard/mcq-exams.ts") }),
      "@/lib/services/student-classes": { linkStudentAccount: async () => { links++; } },
    });
    const request = () => new Request("https://example.test/api/dashboard/mcq/v1/student-link", { method: "PATCH", body: JSON.stringify({ batchId: "b", studentId: "123456", email: "student@example.test", action: "link" }) });
    signedIn = null; assert.equal((await route.PATCH(request())).status, 401);
    signedIn = session;
    assign("false", "Student", { profile: full }); assert.equal((await route.PATCH(request())).status, 403);
    assign("true", "Editor", { practicequiz: { read: true } }); assert.equal((await route.PATCH(request())).status, 403);
    assign("true", "Editor", { practicequiz: { read: true, update: true } }); assert.equal((await route.PATCH(request())).status, 200);
    assert.equal(links, 1);
  });
  await check("enrollment requests can be reviewed once and grant only the approved batch", async () => {
    const records = new Map();
    const requests = {
      insertOne: async (item) => { if (records.has(item._id)) { const e = new Error("duplicate"); e.code = 11000; throw e; } records.set(item._id, { ...item }); },
      updateOne: async (filter, update) => { const item = records.get(filter._id); if (!item || item.status !== filter.status) return { modifiedCount: 0 }; Object.assign(item, update.$set); return { modifiedCount: 1 }; },
      find: (filter) => ({ toArray: async () => [...records.values()].filter((row) => Object.entries(filter).every(([key, value]) => row[key] === value)), sort() { return this; } }),
      findOne: async (filter) => [...records.values()].find((row) => Object.entries(filter).every(([key, value]) => row[key] === value)) ?? null,
    };
    const rules = load("src/lib/dashboard/mcq-exams.ts");
    const service = load("src/lib/services/enrollment.ts", {
      "server-only": {}, "@/lib/dashboard/mcq-exams": rules,
      "@/lib/models/mcq-exams": { mcqBatchesCollection: () => ({ findOne: async ({ _id }) => _id === "batch-a" ? { _id } : null }) },
      "@/lib/models/enrollment-requests": { enrollmentRequests: () => requests },
      "@/lib/models/student-account-links": { studentAccountLinks: () => ({ findOne: async () => null }) },
    });
    const user = { id: "account-a", email: "student@example.test", name: "Student", emailVerified: true };
    const details = { name: "  Student Name  ", mobile: "+880 1712345678", amount: 1500 };
    await assert.rejects(() => service.requestEnrollment({ ...user, emailVerified: false }, "batch-a", details), { status: 403 });
    await assert.rejects(() => service.requestEnrollment(user, "batch-a", { name: "", mobile: "01712345678" }), { status: 400 });
    await assert.rejects(() => service.requestEnrollment(user, "batch-a", { name: "Student", mobile: "abc" }), { status: 400 });
    await assert.rejects(() => service.requestEnrollment(user, "batch-a"), { status: 400 });
    for (const amount of [-1, 1.5, "1500", 1_000_000_000]) await assert.rejects(() => service.requestEnrollment(user, "batch-a", { ...details, amount }), { status: 400 });
    await service.requestEnrollment(user, "batch-a", details);
    await assert.rejects(() => service.requestEnrollment(user, "batch-a", details), { status: 409 });
    const [request] = await service.batchEnrollmentRequests("batch-a");
    assert.equal(request.status, "pending");
    assert.equal(request.name, "Student Name");
    assert.equal(request.mobile, "01712345678");
    assert.equal(request.amount, 1500);
    await service.reviewEnrollment("batch-a", "account-a", "approved", "admin");
    await assert.rejects(() => service.reviewEnrollment("batch-a", "account-a", "rejected", "admin"), { status: 409 });
    const student = load("src/lib/services/student-classes.ts", {
      "server-only": {}, "@/lib/dashboard/mcq-exams": rules, "@/lib/models/auth": {},
      "@/lib/models/mcq-exams": { mcqStudentIdsCollection: () => ({ findOne: async () => null }) },
      "@/lib/models/student-account-links": { studentAccountLinks: () => ({ findOne: async () => null }) },
      "@/lib/models/enrollment-requests": { enrollmentRequests: () => requests },
      "@/lib/services/mcq-exams": { getEnrolledStudentBatches: async (ids) => ids.map((id) => ({ id, quizzes: [] })) },
      "@/lib/services/mcq-class-files": { listBatchClasses: async () => [], downloadBatchClassPdf: async () => "file" },
    });
    assert.deepEqual((await student.linkedStudentClasses(user.id)).batches.map((batch) => batch.id), ["batch-a"]);
    assert.equal(await student.linkedStudentPdf(user.id, "batch-a", "class", "file"), "file");
    await assert.rejects(() => student.linkedStudentPdf(user.id, "batch-b", "class", "file"), { status: 404 });
    assert.equal(await student.linkedStudentClasses("another-user"), null);
    const another = { ...user, id: "account-retry" };
    await service.requestEnrollment(another, "batch-a", details);
    await service.reviewEnrollment("batch-a", another.id, "rejected", "admin");
    await assert.rejects(() => service.requestEnrollment(another, "batch-a", { name: "Updated" }), { status: 400 });
    await service.requestEnrollment(another, "batch-a", { name: "Updated", mobile: "০১৭১২৩৪৫৬৭৮" });
    assert.equal(records.get("batch-a:account-retry").status, "pending");
    assert.equal(records.get("batch-a:account-retry").name, "Updated");
    assert.equal(records.get("batch-a:account-retry").mobile, "01712345678");
    assert.equal(records.get("batch-a:account-retry").amount, null);
  });
  await check("class date and video metadata validate and preserve existing fields", async () => {
    const rows = [];
    const rules = load("src/lib/dashboard/mcq-exams.ts");
    const service = load("src/lib/services/mcq-class-files.ts", {
      "server-only": {}, "@/lib/dashboard/mcq-exams": rules,
      "@/lib/models/mcq-exams": { mcqBatchesCollection: () => ({ findOne: async () => ({ _id: "batch" }) }) },
      "@/lib/models/mcq-class-files": { batchClasses: () => ({ insertOne: async (item) => { rows.push(item); }, updateOne: async (filter, update) => { const item = rows.find((row) => row._id === filter._id && row.batchId === filter.batchId); if (!item) return { matchedCount: 0 }; Object.assign(item, update.$set); return { matchedCount: 1 }; } }) },
    });
    const item = await service.createBatchClass("batch", "Class 1", "2026-12-22", "https://example.test/video");
    assert.equal(item.classDate, "2026-12-22");
    await service.renameBatchClass("batch", item.id, "Renamed");
    assert.equal(rows[0].videoUrl, "https://example.test/video");
    await assert.rejects(() => service.renameBatchClass("batch", item.id, "Class", "2026-02-30"), { status: 400 });
    await assert.rejects(() => service.renameBatchClass("batch", item.id, "Class", "", "javascript:alert(1)"), { status: 400 });
    await service.renameBatchClass("batch", item.id, "Class", "", "");
    assert.equal(rows[0].classDate, null);
    assert.equal(rows[0].videoUrl, null);
  });
  console.log(`Dashboard authorization: ${passed} scenarios passed.`);
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
