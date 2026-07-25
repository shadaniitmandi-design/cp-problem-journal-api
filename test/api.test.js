const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");

const { createApp } = require("../src/app");
const { createProblemStore } = require("../src/problemStore");

async function withTestServer(seedProblems, run) {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "cp-problem-journal-"));
  const dataFile = path.join(tempDir, "problems.json");
  fs.writeFileSync(dataFile, JSON.stringify(seedProblems, null, 2));

  const app = createApp({ store: createProblemStore(dataFile) });
  const server = app.listen(0);

  try {
    await new Promise((resolve) => server.once("listening", resolve));
    const { port } = server.address();
    await run(`http://localhost:${port}`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

const seedProblems = [
  {
    id: 1,
    title: "Two Sum",
    platform: "leetcode",
    difficulty: "easy",
    tags: ["array", "hashmap"],
    revision_needed: false,
    notes: "Classic hashmap problem.",
    solved_date: "2026-07-26",
    created_at: "2026-07-26T00:00:00.000Z"
  },
  {
    id: 2,
    title: "B. Queue at the School",
    platform: "codeforces",
    difficulty: "medium",
    tags: ["implementation"],
    revision_needed: true,
    notes: "Practice simulation.",
    solved_date: "2026-07-26",
    created_at: "2026-07-26T00:00:00.000Z"
  }
];

test("GET /problems returns all problems", async () => {
  await withTestServer(seedProblems, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/problems`);
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.length, 2);
    assert.equal(body[0].title, "Two Sum");
  });
});

test("GET /problems supports filters", async () => {
  await withTestServer(seedProblems, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/problems?platform=codeforces&revision_needed=true`);
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.length, 1);
    assert.equal(body[0].platform, "codeforces");
  });
});

test("POST /problems creates a problem", async () => {
  await withTestServer(seedProblems, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/problems`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: "Valid Parentheses",
        platform: "leetcode",
        difficulty: "easy",
        tags: ["stack"],
        revision_needed: true
      })
    });
    const body = await response.json();

    assert.equal(response.status, 201);
    assert.equal(body.id, 3);
    assert.equal(body.title, "Valid Parentheses");
    assert.deepEqual(body.tags, ["stack"]);
  });
});

test("POST /problems rejects invalid data", async () => {
  await withTestServer(seedProblems, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/problems`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: "",
        platform: "unknown",
        difficulty: "easy"
      })
    });
    const body = await response.json();

    assert.equal(response.status, 400);
    assert.equal(body.error, "Validation failed");
    assert.ok(body.details.includes("title is required"));
  });
});

test("GET /problems/:id returns one problem or 404", async () => {
  await withTestServer(seedProblems, async (baseUrl) => {
    const foundResponse = await fetch(`${baseUrl}/problems/1`);
    const foundBody = await foundResponse.json();
    const missingResponse = await fetch(`${baseUrl}/problems/999`);
    const missingBody = await missingResponse.json();

    assert.equal(foundResponse.status, 200);
    assert.equal(foundBody.title, "Two Sum");
    assert.equal(missingResponse.status, 404);
    assert.equal(missingBody.error, "Problem not found");
  });
});

test("PATCH /problems/:id updates part of a problem", async () => {
  await withTestServer(seedProblems, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/problems/1`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ revision_needed: true })
    });
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.title, "Two Sum");
    assert.equal(body.revision_needed, true);
  });
});

test("DELETE /problems/:id removes a problem", async () => {
  await withTestServer(seedProblems, async (baseUrl) => {
    const deleteResponse = await fetch(`${baseUrl}/problems/1`, { method: "DELETE" });
    const listResponse = await fetch(`${baseUrl}/problems`);
    const body = await listResponse.json();

    assert.equal(deleteResponse.status, 204);
    assert.equal(body.length, 1);
    assert.equal(body[0].id, 2);
  });
});

test("GET /stats summarizes practice data", async () => {
  await withTestServer(seedProblems, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/stats`);
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.total, 2);
    assert.equal(body.revision_needed, 1);
    assert.equal(body.by_platform.leetcode, 1);
    assert.equal(body.by_platform.codeforces, 1);
  });
});
