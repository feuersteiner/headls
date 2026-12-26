import assert from "node:assert/strict";
import { open } from "../server.mjs";
import { defaults, roles, hash, handle, smoke } from "../core.mjs";

const db = open(":memory:");
async function send(data, hooks = defaults) {
  const response = await handle(
    new Request("http://localhost/v1", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(data),
    }),
    db,
    hooks,
  );
  return response.json();
}
await smoke(send, console.log);
const keys = {},
  grants = {};
for (const name of roles) {
  keys[name] = crypto.randomUUID();
  grants[name] = await hash(keys[name]);
}
let root = null;
const task = "billing",
  path = "finance/invoices/1042.md";
async function run(role, op, extra = {}, override = {}, error) {
  const result = await send(
    { repo: "governance", key: keys[role], task, op, expected: root, ...extra },
    { ...defaults, ...override },
  );
  if (error) assert.equal(result.error, error);
  else {
    assert.ok(!result.error, result.error);
    root = result.root;
  }
  return result;
}
await run("owner", "init", { grants });
await run("alex", "task");
await run(
  "alex",
  "save",
  { path, content: "# hand made", created: { kind: "invoice" } },
  {},
  "creation evidence required",
);
const args = { kind: "invoice", number: "1042" };
await run(
  "alex",
  "new",
  args,
  {
    create: () => [
      { path, content: "# valid" },
      { path: "../outside", content: "# forbidden" },
    ],
  },
  "invalid or unauthorized file",
);
assert.deepEqual((await run("alex", "changes")).changes, {});
await run("alex", "new", args);
await run("alex", "new", args, {}, "creation collision");
await run(
  "alex",
  "test",
  {},
  { versions: { ...defaults.versions, test: "checks@3" } },
  "provider version mismatch",
);
await run("alex", "test", {}, { test: () => [] }, "checks failed");
await run(
  "alex",
  "test",
  {},
  { test: () => new Promise(() => {}) },
  "test timeout",
);
await run("alex", "test");
await run("alex", "submit");
const { candidate } = await run("cam", "review");
await run("cam", "approve", { candidate: "other" }, {}, "stale candidate");
await run(
  "cam",
  "approve",
  { candidate },
  { test: () => [{ name: "bad", pass: false, finding: "fail" }] },
  "checks failed",
);
assert.deepEqual((await run("cam", "review")).approvals, []);
await run(
  "cam",
  "approve",
  { candidate },
  {
    test: async (input) => {
      assert.equal(input.stage, "approve");
      assert.ok(Object.isFrozen(input.candidate.tree));
      await run("owner", "team-remove", { team: "reviewers", member: "cam" });
      return defaults.test(input);
    },
  },
  "stale root",
);
assert.deepEqual((await run("alex", "changes")).approvals, []);
assert.deepEqual((await run("cam", "inbox")).requests, []);
assert.equal((await run("guest", "status")).main, 0);
console.log(
  "governance passed: atomic plans, creation evidence, versions, timeout, failed checks and in-flight membership removal",
);
db.close();
