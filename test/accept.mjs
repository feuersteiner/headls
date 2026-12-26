import { execFile } from "node:child_process";
import { promisify } from "node:util";
import {
  mkdtempSync,
  mkdirSync,
  writeFileSync,
  rmSync,
  readFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import { once } from "node:events";
import { serve, open } from "../server.mjs";
import { handle, defaults } from "../core.mjs";
const cli =
  process.env.HEADLS_BIN ||
  fileURLToPath(new URL("../cli.mjs", import.meta.url));
const exec = promisify(execFile);
const root = mkdtempSync(join(process.env.HEADLS_TMP || tmpdir(), "headls-"));
const hosted = process.argv[2];
const base = "https://headls-lab.feuersteiner.chatgpt.site";
const file = join(root, "remote.sqlite");
let server;
async function start() {
  server = serve(file, 0);
  await once(server, "listening");
  return "http://127.0.0.1:" + server.address().port;
}
async function suite(mode) {
  const url = mode === "live" ? base : mode === "http" ? await start() : null;
  console.log(mode, "starting");
  if (mode === "live") {
    const res = await fetch(url + "/v1", {
      method: "POST",
      redirect: "manual",
      headers: { "content-type": "application/json" },
      body: "{}",
    });
    assert.ok([301, 302, 303, 307, 308, 401, 403].includes(res.status));
    console.log("unauthenticated HTTP", res.status);
  }
  const dir = (name) => join(root, mode, name);
  async function cmd(name, ...args) {
    try {
      const { stdout } = await exec(
        process.execPath,
        ["--no-warnings", cli, ...args],
        { cwd: dir(name), timeout: 30000 },
      );
      return JSON.parse(stdout);
    } catch (e) {
      throw Error(name + " " + args[0] + ": " + (e.stderr || "command failed"));
    }
  }
  const fail = (reason, ...args) => assert.rejects(cmd(...args), reason);
  async function client(name, role = name) {
    mkdirSync(dir(name), { recursive: true });
    if (url) await cmd(name, "remote", "add", "origin", url);
    if (name === "owner") return cmd(name, "init");
    return cmd(
      name,
      "join",
      join(dir("owner"), ".headls/invite", role + ".json"),
    );
  }
  const { repo } = await client("owner");
  console.log(mode, "created", repo);
  const inspect = (name, task) => cmd(name, "changes", task);
  async function edit(name, t, path, body) {
    const { file } = await cmd(name, "work", t, path, "--new");
    writeFileSync(join(dir(name), file), body);
    await cmd(name, "save");
  }
  async function review(name, t) {
    await inspect(name, t);
    await cmd(name, "approve", t);
  }
  async function prepare(name, t) {
    await cmd(name, "test", t);
    await cmd(name, "submit", t);
    await review("cam", t);
    await review("dan", t);
  }
  try {
    for (const name of ["alex", "bea", "cam", "dan", "guest"])
      await client(name);
    await fail(/forbidden/, "cam", "task", "x");

    await cmd("alex", "task", "a");
    await fail(/forbidden/, "alex", "work", "a", "docs/../volt/x.md", "--new");
    await edit("alex", "a", "docs/x.md", "# FAIL");
    await fail(/checks failed/, "alex", "submit", "a");
    await fail(/checks failed/, "alex", "test", "a");
    await client("second", "alex");
    await cmd("second", "work", "a", "docs/x.md");
    const w = await cmd("alex", "work", "a", "docs/x.md");
    writeFileSync(join(dir("alex"), w.file), "# winner");
    await cmd("alex", "save");
    await fail(/stale root/, "second", "save");
    const retained = await cmd("second", "abandon");
    assert.equal(
      readFileSync(join(dir("second"), retained.retained), "utf8"),
      "# FAIL",
    );
    console.log(mode, "stale draft preserved");
    await fail(/fresh test required/, "alex", "submit", "a");
    await cmd("alex", "test", "a");
    await inspect("cam", "a");
    await fail(/fresh request required/, "cam", "approve", "a");
    await cmd("alex", "submit", "a");
    await inspect("alex", "a");
    await fail(/review denied/, "alex", "approve", "a");
    await review("cam", "a");
    await inspect("cam", "a");
    await fail(/review denied/, "cam", "approve", "a");
    await inspect("alex", "a");
    await fail(/two current/, "alex", "publish", "a");
    await review("dan", "a");
    console.log(
      mode,
      "checks, role separation, duplicate and insufficient reviews refused",
    );
    await cmd("bea", "status");
    await cmd("bea", "task", "b");
    await fail(/forbidden/, "bea", "work", "b", "volt/x.md", "--new");
    await edit("bea", "b", "docs/x.md", "# competing");
    await prepare("bea", "b");
    await inspect("alex", "a");
    await inspect("bea", "b");
    const race = await Promise.allSettled([
      cmd("alex", "publish", "a"),
      cmd("bea", "publish", "b"),
    ]);
    assert.equal(race.filter((x) => x.status === "fulfilled").length, 1);
    assert.match(
      String(race.find((x) => x.status === "rejected").reason),
      /stale root/,
    );
    const alexWon = race[0].status === "fulfilled";
    const [loser, t] = alexWon ? ["bea", "b"] : ["alex", "a"];
    assert.deepEqual((await inspect(loser, t)).conflicts, ["docs/x.md"]);
    await fail(/conflict/, loser, "publish", t);
    const snapshot = await client("fresh", "guest");
    assert.equal(snapshot.main, 1);
    assert.equal(
      (await cmd("fresh", "read", "docs/x.md")).content,
      alexWon ? "# winner" : "# competing",
    );
    console.log(
      mode,
      "one CAS winner, stale loser, conflict, fresh client read main=1",
    );
    await cmd("alex", "status");
    if (mode !== "live") {
      await cmd("alex", "task", "billing");
      await cmd("alex", "new", "billing", "invoice", "1042");
      await cmd("alex", "test", "billing");
      assert.deepEqual((await cmd("cam", "inbox")).requests, []);
      await cmd("alex", "submit", "billing");
      const [{ candidate }] = (await cmd("cam", "inbox")).requests;
      for (const name of ["cam", "dan"]) {
        const report = await cmd(name, "review", "billing");
        assert.equal(report.candidate, candidate);
        assert.deepEqual(report.rules.teams, ["leadership"]);
        assert.equal(report.findings[0].pass, true);
        await cmd(name, "approve", candidate);
      }
      await inspect("alex", "billing");
      await cmd("alex", "publish", candidate);
      assert.equal(
        (await cmd("alex", "read", "finance/invoices/1042.md")).content,
        "# Invoice 1042\n",
      );
      await cmd("owner", "status");
      await cmd("owner", "team", "remove", "leadership", "dan");
      await cmd("alex", "status");
      await cmd("alex", "task", "mixed");
      await cmd("alex", "new", "mixed", "invoice", "1043");
      await edit("alex", "mixed", "docs/y.md", "# mixed");
      await prepare("alex", "mixed");
      await inspect("alex", "mixed");
      await fail(/including directory teams/, "alex", "publish", "mixed");
      await fail(/file missing/, "guest", "read", "docs/y.md");
      await fail(/file missing/, "guest", "read", "finance/invoices/1043.md");
      console.log(
        mode,
        "exact invoice approvals passed, absent Leadership blocked entire mixed publish",
      );
    }
    await cmd("alex", "task", "c");
    await edit("alex", "c", "volt/pay.md", "# synthetic");
    await fail(/task unavailable/, "guest", "changes", "c");
    await fail(/forbidden/, "guest", "read", "volt/pay.md");
    await prepare("alex", "c");
    const rewrite = await cmd("alex", "work", "c", "volt/pay.md");
    writeFileSync(join(dir("alex"), rewrite.file), "# updated");
    await cmd("alex", "save");
    const invalidated = await inspect("alex", "c");
    assert.deepEqual(invalidated.approvals, []);
    assert.equal(invalidated.checked, false);
    await fail(/fresh test/, "alex", "publish", "c");
    await prepare("alex", "c");
    await inspect("alex", "c");
    await cmd("owner", "status");
    await cmd("owner", "revoke", "dan");
    await fail(/stale root/, "alex", "publish", "c");
    assert.equal((await inspect("alex", "c")).checked, false);
    await fail(/fresh test/, "alex", "publish", "c");
    await fail(/forbidden/, "dan", "status");
    assert.equal((await cmd("owner", "status")).main, mode === "live" ? 1 : 2);
    console.log(
      mode,
      "volt denied, revocation invalidated evidence, no partial publish",
    );
    if (url) {
      await cmd("guest", "status");
      const c = JSON.parse(
        readFileSync(join(dir("guest"), ".headls/client.json")),
      );
      const headers = { "content-type": "application/json" };
      if (mode === "live")
        headers["OAI-Sites-Authorization"] =
          "Bearer " + process.env.HEADLS_SITES_TOKEN;
      for (const key of [c.key, crypto.randomUUID()]) {
        const res = await fetch(url + "/v1", {
          method: "POST",
          headers,
          redirect: "manual",
          body: JSON.stringify({
            repo,
            key,
            actor: "owner",
            op: "cleanup",
            expected: c.root,
          }),
        });
        assert.equal(res.status, 403);
        assert.equal((await res.json()).error, "forbidden");
      }
      console.log(mode, "forged identity and unauthorized cleanup refused");
    }
    if (!url) {
      const db = open(join(dir("owner"), ".headls/local.sqlite"));
      const c = JSON.parse(
        readFileSync(join(dir("alex"), ".headls/client.json")),
      );
      for (const [op, missing] of [
        ["test", "test"],
        ["test", "structure"],
        ["template", "create"],
      ]) {
        const req = new Request("http://localhost/v1", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            ...c,
            op,
            path: "docs/q.md",
            task: "c",
            expected: c.root,
          }),
        });
        const res = await handle(req, db, {
          ...defaults,
          [missing]: undefined,
        });
        assert.match((await res.json()).error, /missing .* provider/);
      }
      db.close();
      console.log("missing structure/create/test providers refused");
    }
  } finally {
    await cmd("owner", "status");
    await cmd("owner", "cleanup", repo);
    await fail(/repository missing/, "guest", "status");
    console.log(mode, "cleanup verified");
  }
}
try {
  if (hosted) {
    assert.equal(hosted, "live");
    await suite("live");
  } else {
    await suite("local");
    await suite("http");
  }
  rmSync(root, { recursive: true });
} catch (e) {
  console.error("Retained test clients in", root);
  throw e;
} finally {
  server?.close();
}
