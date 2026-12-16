import assert from "node:assert/strict";

const BASE = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, "");
const FORBIDDEN_KEYS = new Set(["_id", "__v", "importedHash", "sourceKey"]);

let passed = 0;
let failed = 0;

function checkNoForbiddenKeys(obj, path = "root") {
  if (!obj || typeof obj !== "object") return;
  if (Array.isArray(obj)) {
    obj.forEach((item, idx) => checkNoForbiddenKeys(item, `${path}[${idx}]`));
    return;
  }
  for (const [k, v] of Object.entries(obj)) {
    if (FORBIDDEN_KEYS.has(k)) {
      throw new Error(`Forbidden key "${k}" found at ${path}.${k}`);
    }
    checkNoForbiddenKeys(v, `${path}.${k}`);
  }
}

async function getJson(urlPath) {
  const res = await fetch(`${BASE}${urlPath}`);
  const body = await res.json();
  checkNoForbiddenKeys(body, urlPath);
  return { status: res.status, body };
}

async function runTest(name, fn) {
  try {
    await fn();
    passed += 1;
    console.log(`PASS: ${name}`);
  } catch (err) {
    failed += 1;
    console.error(`FAIL: ${name} -> ${err.message}`);
  }
}

async function main() {
  await runTest("GET /api/health returns ok", async () => {
    const { status, body } = await getJson("/api/health");
    assert.equal(status, 200);
    assert.equal(body.data.ok, true);
    assert.equal(body.data.db.ok, 1);
  });

  let firstGuideSlug = "javascript-core";
  let firstSectionSlug = "";
  let firstQuestionId = "";

  await runTest("GET /api/guides returns groups and comingSoon", async () => {
    const { status, body } = await getJson("/api/guides");
    assert.equal(status, 200);
    assert.ok(Array.isArray(body.data.groups));
    assert.ok(body.data.groups.length > 0);
    assert.ok(Array.isArray(body.data.comingSoon));
    assert.equal(body.data.comingSoon.length, 10);
    const totalGuides =
      body.data.groups.reduce((sum, g) => sum + g.guides.length, 0) + body.data.comingSoon.length;
    assert.equal(totalGuides, 29);
  });

  await runTest("GET /api/guides/[slug] returns guide detail", async () => {
    const { status, body } = await getJson(`/api/guides/${firstGuideSlug}`);
    assert.equal(status, 200);
    assert.equal(body.data.slug, firstGuideSlug);
    assert.ok(body.data.sections.length > 0);
    firstSectionSlug = body.data.sections[0].slug;
  });

  await runTest("GET /api/guides/[slug]/sections returns ordered sections", async () => {
    const { status, body } = await getJson(`/api/guides/${firstGuideSlug}/sections`);
    assert.equal(status, 200);
    assert.ok(body.data.length > 0);
  });

  await runTest("GET /api/guides/[slug]/questions paginates without overlap", async () => {
    const p1 = await getJson(`/api/guides/${firstGuideSlug}/questions?page=1&limit=5`);
    const p2 = await getJson(`/api/guides/${firstGuideSlug}/questions?page=2&limit=5`);
    assert.equal(p1.status, 200);
    assert.equal(p2.status, 200);
    assert.equal(p1.body.data.length, 5);
    assert.equal(p2.body.data.length, 5);
    const ids1 = new Set(p1.body.data.map((q) => q.id));
    for (const q of p2.body.data) {
      assert.ok(!ids1.has(q.id), "Page 1 and Page 2 overlapped");
    }
    firstQuestionId = p1.body.data[1].id;
  });

  await runTest("GET /api/guides/[slug]/questions clamps limit=1000 to 100", async () => {
    const { status, body } = await getJson(`/api/guides/${firstGuideSlug}/questions?limit=1000`);
    assert.equal(status, 200);
    assert.equal(body.meta.limit, 100);
  });

  await runTest("GET /api/guides/[slug]/sections/[sectionSlug]/questions returns whole section", async () => {
    const { status, body } = await getJson(
      `/api/guides/${firstGuideSlug}/sections/${firstSectionSlug}/questions`
    );
    assert.equal(status, 200);
    assert.ok(body.data.questions.length > 0);
  });

  await runTest("GET /api/questions/[id] returns question with prevId/nextId", async () => {
    const { status, body } = await getJson(`/api/questions/${firstQuestionId}`);
    assert.equal(status, 200);
    assert.equal(body.data.id, firstQuestionId);
    assert.ok(body.data.prevId !== undefined);
    assert.ok(body.data.nextId !== undefined);
  });

  await runTest("Invalid slug returns 404 JSON", async () => {
    const { status, body } = await getJson("/api/guides/does-not-exist-xyz");
    assert.equal(status, 404);
    assert.equal(body.error.code, "NOT_FOUND");
  });

  await runTest("Invalid question id returns 400 or 404 JSON", async () => {
    const { status, body } = await getJson("/api/questions/not-an-id");
    assert.ok(status === 400 || status === 404);
    assert.ok(body.error.code);
  });

  await runTest("Draft guide slug is not accessible", async () => {
    const { status, body } = await getJson("/api/guides/accessibility");
    assert.equal(status, 404);
    assert.equal(body.error.code, "NOT_FOUND");
  });

  await runTest("Search common term 'closure'", async () => {
    const { status, body } = await getJson("/api/search?q=closure");
    assert.equal(status, 200);
    assert.ok(body.data.length > 0);
  });

  await runTest("Search partial term 'clos'", async () => {
    const { status, body } = await getJson("/api/search?q=clos");
    assert.equal(status, 200);
    assert.ok(body.data.length > 0);
  });

  await runTest("Search regex characters '(.*' does not crash", async () => {
    const { status } = await getJson("/api/search?q=" + encodeURIComponent("(.*"));
    assert.equal(status, 200);
  });

  await runTest("Search 1-char query returns 400", async () => {
    const { status, body } = await getJson("/api/search?q=a");
    assert.equal(status, 400);
    assert.equal(body.error.code, "VALIDATION_ERROR");
  });

  await runTest("Unsupported method POST /api/guides returns 405", async () => {
    const res = await fetch(`${BASE}/api/guides`, { method: "POST" });
    const body = await res.json();
    assert.equal(res.status, 405);
    assert.equal(body.error.code, "METHOD_NOT_ALLOWED");
  });

  console.log(`\nSmoke test summary: ${passed} passed, ${failed} failed.`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error("Smoke test crashed:", err.message);
  process.exit(1);
});
