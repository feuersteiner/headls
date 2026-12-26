// The trusted host supplies providers. A request can never supply executable code.
export const roles = ["owner", "alex", "bea", "cam", "dan", "guest"];
const editors = ["alex", "bea"],
  reviewers = ["cam", "dan"];
const paths = /^(docs|volt)\/[a-z0-9][a-z0-9_-]{0,40}\.md$/;
export const defaults = {
  structure: (path) => paths.test(path),
  create: (path) => "# " + path.split("/")[1].slice(0, -3) + "\n",
  test: (tree) =>
    Object.values(tree).every((v) => v.startsWith("# ") && !v.includes("FAIL")),
};
class Refusal extends Error {}
function requireOK(ok, reason = "forbidden") {
  if (!ok) throw new Refusal(reason);
}
export async function hash(value) {
  const bytes = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value),
  );
  return Array.from(new Uint8Array(bytes), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
}
const latest = "SELECT * FROM roots WHERE repo=? ORDER BY seq DESC LIMIT 1";
async function transition(db, q, hooks) {
  const { repo, key, op, task: id, path, content, expected } = q;
  requireOK(
    typeof repo === "string" &&
      /^[a-z0-9-]{4,48}$/.test(repo) &&
      typeof key === "string" &&
      key.length >= 32,
    "invalid credentials",
  );
  const row = await db.prepare(latest).bind(repo).first();
  const prior = row?.digest ?? null;
  if (row) requireOK((await hash(row.body)) === prior, "damaged object");
  let s, actor;
  if (op === "init") {
    requireOK(!row, "already exists");
    const keys = roles.map((r) => q.grants?.[r]);
    requireOK(
      keys.every((k) => typeof k === "string" && /^[0-9a-f]{64}$/.test(k)) &&
        new Set(keys).size === roles.length &&
        keys[0] === (await hash(key)),
      "bad grants",
    );
    s = {
      repo,
      instance: crypto.randomUUID(),
      seq: 0,
      grants: q.grants,
      disabled: [],
      policy: 1,
      main: 0,
      tree: {},
      tasks: {},
      events: [],
    };
    actor = "owner";
  } else {
    requireOK(row, "repository missing");
    s = JSON.parse(row.body);
    requireOK(s.repo === repo && s.seq === row.seq, "damaged object");
    const fingerprint = await hash(key);
    actor = roles.find((r) => s.grants[r] === fingerprint);
    requireOK(actor && !s.disabled.includes(actor));
  }
  const active = (r) => !s.disabled.includes(r);
  const visible = (p, r = actor) =>
    typeof p === "string" &&
    paths.test(p) &&
    (!p.startsWith("volt/") || ["alex", "cam", "dan"].includes(r));
  const canEdit = (r, p) => active(r) && editors.includes(r) && visible(p, r);
  const task =
    typeof id === "string" && Object.hasOwn(s.tasks, id) ? s.tasks[id] : null;
  const header = () => ({
    repo,
    actor,
    main: s.main,
    policy: s.policy,
    root: prior,
  });
  const scope = (t) => Object.keys(t.edits);
  const allowed = (t) => scope(t).every((p) => visible(p));
  const conflicts = (t) =>
    scope(t).filter((p) => (s.tree[p] ?? null) !== t.base[p]);
  const basis = (t) => [s.main, s.policy, t.rev].join(".");
  const view = (t) => ({ ...s.tree, ...t.edits });
  const check = async (name, ...args) => {
    requireOK(
      typeof hooks?.[name] === "function",
      "missing " + name + " provider",
    );
    return await hooks[name](...args);
  };
  const show = (t) => ({
    author: t.author,
    revision: t.rev,
    candidate: basis(t),
    conflicts: conflicts(t),
    published: t.done,
    changes: t.edits,
    checked: t.checked === basis(t),
    requested: t.request === basis(t),
    approvals: t.request === basis(t) ? t.approvals : [],
  });
  if (op === "status")
    return {
      ...header(),
      paths: Object.keys(s.tree).filter((p) => visible(p)),
      tasks: Object.keys(s.tasks).filter((i) => allowed(s.tasks[i])),
    };
  if (op === "read") {
    requireOK(visible(path));
    if (id)
      requireOK(
        task && allowed(task) && !task.done && !conflicts(task).length,
        "task unavailable",
      );
    const value = (task ? view(task) : s.tree)[path];
    requireOK(value !== undefined, "file missing");
    return { ...header(), path, content: value };
  }
  if (op === "changes") {
    requireOK(task && allowed(task), "task unavailable");
    return { ...header(), ...show(task) };
  }
  if (op === "template") {
    requireOK(canEdit(actor, path));
    const content = await check("create", path);
    requireOK(typeof content === "string", "invalid create result");
    return { ...header(), content };
  }
  requireOK(expected === prior, "stale root");
  if (op === "cleanup") {
    requireOK(actor === "owner");
    const result = await db
      .prepare(
        "DELETE FROM roots WHERE repo=? AND (SELECT digest FROM roots WHERE repo=? ORDER BY seq DESC LIMIT 1)=?",
      )
      .bind(repo, repo, prior)
      .run();
    requireOK(result.meta.changes > 0, "stale root");
    return { removed: repo };
  }
  if (op === "revoke") {
    requireOK(
      actor === "owner" &&
        roles.slice(1).includes(q.member) &&
        active(q.member),
    );
    s.disabled.push(q.member);
    s.policy++;
  } else if (op === "task") {
    requireOK(editors.includes(actor));
    requireOK(
      typeof id === "string" && /^[a-z][a-z0-9-]{0,29}$/.test(id) && !task,
      "invalid or duplicate task",
    );
    s.tasks[id] = {
      author: actor,
      base: {},
      edits: {},
      rev: 0,
      approvals: [],
      done: false,
    };
  } else if (op !== "init") {
    requireOK(task && allowed(task) && !task.done, "task unavailable");
    const own = actor === task.author;
    if (op === "save") {
      requireOK(own && canEdit(actor, path));
      requireOK(
        typeof content === "string" &&
          content.length <= 8192 &&
          (await check("structure", path)) === true,
        "structure rejected",
      );
      if (!Object.hasOwn(task.base, path))
        task.base[path] = s.tree[path] ?? null;
      task.edits[path] = content;
      task.rev++;
      task.approvals = [];
    } else {
      const files = scope(task),
        candidate = basis(task);
      requireOK(
        files.length && files.every((p) => canEdit(task.author, p)),
        "no authorized edits",
      );
      requireOK(!conflicts(task).length, "conflict");
      for (const p of files)
        requireOK((await check("structure", p)) === true, "structure rejected");
      requireOK((await check("test", view(task))) === true, "checks failed");
      if (op === "test") {
        requireOK(own);
        task.checked = candidate;
      } else {
        requireOK(task.checked === candidate, "fresh test required");
        if (op === "submit") {
          requireOK(own && task.request !== candidate, "invalid submission");
          task.request = candidate;
          task.approvals = [];
        } else {
          requireOK(task.request === candidate, "fresh request required");
          const eligible = (r) =>
            r !== task.author &&
            active(r) &&
            reviewers.includes(r) &&
            files.every((p) => visible(p, r));
          if (op === "approve") {
            requireOK(
              eligible(actor) && !task.approvals.includes(actor),
              "review denied",
            );
            task.approvals.push(actor);
          } else {
            requireOK(op === "publish" && own);
            requireOK(
              reviewers.every((r) => eligible(r) && task.approvals.includes(r)),
              "two current reviews required",
            );
            s.tree = view(task);
            s.main++;
            task.done = true;
          }
        }
      }
    }
  }
  s.seq++;
  s.parent = prior;
  s.events.push({
    op,
    actor,
    task: typeof id === "string" ? id : null,
    main: s.main,
    policy: s.policy,
  });
  const body = JSON.stringify(s),
    root = await hash(body);
  requireOK(body.length < 180000, "demo capacity reached");
  // Never overwrite. The predecessor must still be the tip, even across cleanup.
  const sql = prior
    ? "INSERT INTO roots SELECT ?,?,?,? WHERE (SELECT digest FROM roots WHERE repo=? ORDER BY seq DESC LIMIT 1)=?"
    : "INSERT OR IGNORE INTO roots VALUES(?,?,?,?)";
  const result = await db
    .prepare(sql)
    .bind(repo, s.seq, root, body, ...(prior ? [repo, prior] : []))
    .run();
  requireOK(result.meta.changes === 1, "stale root");
  return { ...header(), root, op };
}
export async function handle(request, db, hooks = defaults) {
  try {
    const url = new URL(request.url);
    if (url.pathname === "/" && request.method === "GET")
      return landing(url.origin);
    requireOK(
      url.pathname === "/v1" &&
        request.method === "POST" &&
        request.headers.get("content-type") === "application/json",
      "invalid request",
    );
    const data = await transition(db, await request.json(), hooks);
    return Response.json(data, { headers: { "cache-control": "no-store" } });
  } catch (e) {
    const reason = e instanceof Refusal ? e.message : "provider error";
    return Response.json(
      { error: reason },
      {
        status:
          reason === "stale root"
            ? 409
            : reason === "provider error"
              ? 503
              : 403,
      },
    );
  }
}
export default {
  fetch(request, env) {
    return handle(request, env.DB);
  },
};

// Same-origin browser smoke test. All credentials live only in this function.
export async function smoke(send, log) {
  const repo = "smoke-" + crypto.randomUUID();
  const clients = {},
    grants = {};
  for (const role of roles) {
    const key = crypto.randomUUID();
    grants[role] = await hash(key);
    clients[role] = { key, repo, expected: null };
  }
  async function call(role, op, args = {}) {
    const c = clients[role];
    const r = await send({ ...c, op, ...args });
    if (r.error) throw Error(r.error);
    c.expected = r.root;
    return r;
  }
  const task = "intro",
    path = "docs/hello.md",
    content = "# Hello";
  await call("owner", "init", { grants });
  try {
    log("Created " + repo);
    await call("alex", "status");
    await call("alex", "task", { task });
    await call("alex", "save", { task, path, content });
    await call("alex", "test", { task });
    await call("alex", "submit", { task });
    log("Checked and submitted docs/hello.md");
    for (const role of ["cam", "dan"]) {
      const view = await call(role, "changes", { task });
      if (view.changes[path] !== content || !view.checked)
        throw Error("Incorrect candidate");
      await call(role, "approve", { task });
      log("Approved by " + role);
    }
    await call("alex", "changes", { task });
    const race = await Promise.all(
      [1, 2].map(() => send({ ...clients.alex, op: "publish", task })),
    );
    if (
      race.filter((r) => r.main === 1).length !== 1 ||
      race.filter((r) => r.error === "stale root").length !== 1
    )
      throw Error("Concurrent publish mismatch");
    log("One publish accepted · stale publish rejected");
    if ((await call("guest", "read", { path })).content !== content)
      throw Error("Read mismatch");
    log("Fresh guest read verified");
  } finally {
    await call("owner", "status");
    await call("owner", "cleanup");
    log("Removed synthetic repository");
  }
}
function landing(origin) {
  return new Response(
    `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>headls · Repository lab</title>
<style>
body{background:#102224;color:#f5f3e7;margin:8vh auto;width:min(88%,760px);font:17px/1.5 system-ui}header{display:flex;justify-content:space-between;border-bottom:1px solid #45615e;padding-bottom:24px;color:#a6eac0;font:16px monospace}h1{font-size:clamp(34px,6vw,58px);letter-spacing:-.05em;line-height:1.04;margin:56px 0 16px}p{color:#bdceca;max-width:60ch}button{border:none;background:#abedbd;color:#102224;font:bold 16px system-ui;padding:14px 22px;border-radius:6px;cursor:pointer}button:disabled{opacity:.5}pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#081719;padding:20px;border-radius:8px;font:14px/1.7 monospace}h2{font-size:20px;margin-top:40px}
</style><header><b>headls / main</b><span>Private lab</span></header>
<h1>Test a publish race</h1><p>Create a temporary repository, collect two reviews and send two competing publishes to the same revision. The test removes its own data when it finishes.</p>
<button id="run">Run remote test →</button><pre id="result" aria-live="polite">Ready for a synthetic test.</pre>
<h2>Connect from your terminal</h2><p>Set HEADLS_SITES_TOKEN in your shell first. Use a fresh directory for each client.</p>
<pre>headls remote add origin ${origin}
headls init</pre>
<script>
const roles=${JSON.stringify(roles)}
${hash.toString()}
${smoke.toString()}
const button=document.querySelector('#run'),box=document.querySelector('#result')
button.onclick=async()=>{
 button.disabled=true;box.textContent=''
 const log=s=>box.textContent+=s+'\\n'
 try{
 await smoke(async data=>(await fetch('/v1',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(data)})).json(),log)
 log('Passed')
 }catch(e){log('Stopped · '+e.message)}finally{button.disabled=false}
}
</script></html>`,
    {
      headers: {
        "content-type": "text/html;charset=utf-8",
        "cache-control": "no-store",
      },
    },
  );
}
