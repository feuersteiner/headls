#!/usr/bin/env node
import {
  existsSync,
  readFileSync,
  writeFileSync,
  mkdirSync,
  renameSync,
} from "node:fs";
import { resolve, dirname } from "node:path";
import { roles, hash, handle } from "./core.mjs";
process.umask(0o077);
const site = "https://headls-lab.feuersteiner.chatgpt.site";
const conf = ".headls/client.json",
  remote = ".headls/origin",
  work = ".headls/work.json";
const read = (file) => JSON.parse(readFileSync(file, "utf8"));
function write(file, data) {
  mkdirSync(dirname(file), { recursive: true });
  const tmp = file + "." + crypto.randomUUID();
  writeFileSync(tmp, JSON.stringify(data) + "\n", { flag: "wx" });
  renameSync(tmp, file);
}
function insist(ok, message) {
  if (!ok) throw Error(message);
}
function validate(url) {
  insist(
    url === site || /^http:\/\/127\.0\.0\.1:[0-9]{1,5}$/.test(url),
    "unsupported origin",
  );
}
async function call(c, op, data = {}) {
  const q = { key: c.key, repo: c.repo, expected: c.root, op, ...data };
  const headers = { "content-type": "application/json" };
  const init = {
    method: "POST",
    headers,
    body: JSON.stringify(q),
    redirect: "manual",
    signal: AbortSignal.timeout(20000),
  };
  let res;
  if (c.origin) {
    validate(c.origin);
    if (c.origin === site) {
      insist(process.env.HEADLS_SITES_TOKEN, "HEADLS_SITES_TOKEN required");
      headers["OAI-Sites-Authorization"] =
        "Bearer " + process.env.HEADLS_SITES_TOKEN;
    }
    res = await fetch(c.origin + "/v1", init);
  } else {
    const { open } = await import("./server.mjs");
    const db = open(c.db);
    try {
      res = await handle(new Request("http://localhost/v1", init), db);
    } finally {
      db.close();
    }
  }
  const result = await res
    .json()
    .catch(() => ({ error: "access or transport error " + res.status }));
  insist(res.ok && !result.error, result.error || "request failed");
  return result;
}
async function run() {
  const [op, raw, b, d] = process.argv.slice(2).filter((x) => x !== "--json");
  const a = ["approve", "publish"].includes(op) ? raw?.split("@")[0] : raw;
  if (!op || op === "--help")
    return {
      commands: [
        "remote add origin URL",
        "init [repo]",
        "join INVITATION",
        "status",
        "task NAME",
        "read PATH [TASK]",
        "work TASK PATH [--new]",
        "save",
        "abandon",
        "changes TASK",
        "new TASK invoice NUMBER",
        "inbox",
        "review TASK",
        "team remove TEAM MEMBER",
        "test TASK",
        "submit TASK",
        "approve TASK",
        "publish TASK",
        "revoke MEMBER",
        "cleanup REPO",
      ],
    };
  if (op === "remote") {
    insist(
      a === "add" && b === "origin" && !existsSync(conf) && !existsSync(remote),
      "remote add origin URL in a fresh directory",
    );
    validate(d);
    write(remote, d);
    return { origin: d };
  }
  const origin = existsSync(remote) ? read(remote) : undefined;
  if (op === "init" || op === "join") {
    insist(!existsSync(conf), "already joined");
    if (op === "join") {
      const c = read(a);
      insist(c.origin === origin, "configure matching origin first");
      const r = await call(c, "status");
      write(conf, { ...c, root: r.root });
      return r;
    }
    const repo = a || "demo-" + crypto.randomUUID();
    mkdirSync(".headls", { recursive: true });
    const clients = {},
      grants = {};
    for (const role of roles) {
      const key = crypto.randomUUID();
      clients[role] = {
        repo,
        key,
        origin,
        db: origin ? undefined : resolve(".headls/local.sqlite"),
        root: null,
      };
      grants[role] = await hash(key);
    }
    const r = await call(clients.owner, "init", { grants });
    for (const role of roles.slice(1))
      write(".headls/invite/" + role + ".json", clients[role]);
    write(conf, { ...clients.owner, root: r.root });
    return { ...r, invitations: ".headls/invite/" };
  }
  const c = read(conf);
  insist(c.origin === origin, "origin changed");
  let r;
  if (op === "abandon") {
    const w = read(work);
    renameSync(work, work + "." + crypto.randomUUID());
    return { retained: w.file };
  }
  if (op === "new") r = await call(c, "new", { task: a, kind: b, number: d });
  else if (op === "team") {
    insist(a === "remove", "team remove TEAM MEMBER");
    r = await call(c, "team-remove", { team: b, member: d });
  } else if (op === "work") {
    const details = await call(c, "changes", { task: a });
    insist(
      details.author === details.actor && !details.published,
      "not an active author",
    );
    insist(!existsSync(work), "unfinished work");
    r = await call(c, d === "--new" ? "template" : "read", {
      task: a,
      path: b,
    });
    insist(details.root === r.root, "stale root");
    if (d === "--new") {
      const ch = details;
      const status = await call(c, "status");
      insist(
        ch.root === r.root &&
          status.root === r.root &&
          !Object.hasOwn(ch.changes, b) &&
          !status.paths.includes(b),
        "already exists or stale",
      );
    }
    const file = "draft-" + crypto.randomUUID() + ".md";
    writeFileSync(file, r.content, { flag: "wx" });
    write(work, { task: a, path: b, root: r.root, file });
    r = { root: r.root, file };
  } else if (op === "save") {
    const w = read(work);
    r = await call({ ...c, root: w.root }, "save", {
      task: w.task,
      path: w.path,
      content: readFileSync(w.file, "utf8"),
    });
    renameSync(work, work + "." + crypto.randomUUID());
  } else {
    insist(
      [
        "status",
        "read",
        "task",
        "changes",
        "inbox",
        "review",
        "test",
        "submit",
        "approve",
        "publish",
        "revoke",
        "cleanup",
      ].includes(op),
      "unknown command",
    );
    if (op === "cleanup")
      insist(a === c.repo, "specify exact repo for cleanup");
    if (["approve", "publish"].includes(op))
      insist(
        c.reviewed === a && (raw === a || raw === c.candidate),
        "inspect changes first",
      );
    r = await call(
      c,
      op,
      op === "read"
        ? { path: a, task: b }
        : op === "revoke"
          ? { member: a }
          : { task: a, candidate: c.candidate },
    );
  }
  if (r.root)
    write(conf, {
      ...c,
      root: r.root,
      reviewed: ["changes", "review"].includes(op) ? a : undefined,
      candidate: r.candidate,
    });
  return r;
}
run()
  .then((data) => console.log(JSON.stringify(data)))
  .catch((e) => {
    console.error(JSON.stringify({ error: e.message }));
    process.exitCode = 1;
  });
