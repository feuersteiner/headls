// The trusted host supplies providers. A request can never supply executable code.
export const roles = ["owner", "alex", "bea", "cam", "dan", "guest"];
const editors = ["alex", "bea"],
  reviewers = ["cam", "dan"];
const paths = /^(docs|volt)\/[a-z0-9][a-z0-9_-]{0,40}\.md$/;
const invoice = /^finance\/invoices\/[1-9][0-9]{0,8}\.md$/;
const supported = (p) =>
  typeof p === "string" && (paths.test(p) || invoice.test(p));
const safeText = (v) => typeof v === "string" && v.length <= 8192;
const teams = { editors, finance: ["alex"], reviewers, leadership: ["dan"] };
export const defaults = {
  versions: { structure: "layout@2", create: "recipes@2", test: "checks@2" },
  structure: ({ tree, changes }) =>
    Object.keys(tree).map((path) => ({
      path,
      allowed: supported(path),
      workflow: invoice.test(path) ? "invoice" : null,
      reason: supported(path) ? "" : "unsupported path",
    })),
  create: ({ kind, inputs }) =>
    kind === "invoice"
      ? [
          {
            path: "finance/invoices/" + inputs.number + ".md",
            content: "# Invoice " + inputs.number + "\n",
          },
        ]
      : [
          {
            path: inputs.path,
            content: "# " + inputs.path.split("/").at(-1).slice(0, -3) + "\n",
          },
        ],
  test: ({ candidate, stage }) => [
    {
      name: "markdown",
      pass: Object.values(candidate.tree).every(
        (v) => v.startsWith("# ") && !v.includes("FAIL"),
      ),
      finding: "Require heading and exclude FAIL",
    },
  ],
};
function freeze(value) {
  if (value && typeof value === "object") {
    for (const child of Object.values(value)) freeze(child);
    Object.freeze(value);
  }
  return value;
}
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
      teams: structuredClone(teams),
      versions: structuredClone(hooks.versions),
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
  s.teams ??= structuredClone(teams);
  const member = (r, team) => active(r) && s.teams[team].includes(r);
  const visible = (p, r = actor) =>
    typeof p === "string" &&
    supported(p) &&
    (!p.startsWith("volt/") || ["alex", "cam", "dan"].includes(r));
  const canEdit = (r, p) =>
    member(r, invoice.test(p) ? "finance" : "editors") && visible(p, r);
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
  const version = JSON.stringify(hooks?.versions);
  const pinned =
    Boolean(s.versions) &&
    JSON.stringify(s.versions) === version &&
    ["structure", "create", "test"].every(
      (k) =>
        typeof hooks.versions[k] === "string" && hooks.versions[k].length > 0,
    );
  const suffix = await hash(
    JSON.stringify([s.instance, s.main, s.policy, version]),
  );
  const basis = (t, name = id) =>
    t.done ? t.accepted : name + "@" + t.rev + "-" + suffix;
  const view = (t) => ({ ...s.tree, ...t.edits });
  const check = async (name, args) => {
    requireOK(
      typeof hooks?.[name] === "function",
      "missing " + name + " provider",
    );
    requireOK(pinned, "provider version mismatch");
    let timer;
    try {
      const out = await Promise.race([
        Promise.resolve().then(() =>
          hooks[name](freeze(structuredClone(args))),
        ),
        new Promise((_, reject) => {
          timer = setTimeout(
            () => reject(new Refusal(name + " timeout")),
            1500,
          );
        }),
      ]);
      requireOK(
        JSON.stringify(hooks.versions) === version,
        "provider version mismatch",
      );
      return structuredClone(out);
    } finally {
      clearTimeout(timer);
    }
  };
  const layout = async (t) => {
    const tree = view(t);
    const rules = await check("structure", { tree, changes: t.edits });
    requireOK(
      Array.isArray(rules) && rules.length === Object.keys(tree).length,
      "invalid structure result",
    );
    const seen = new Set();
    for (const rule of rules) {
      requireOK(
        rule &&
          typeof rule.path === "string" &&
          Object.hasOwn(tree, rule.path) &&
          !seen.has(rule.path) &&
          rule.allowed === true &&
          (rule.workflow === null ||
            (typeof rule.workflow === "string" && rule.workflow.length > 0)),
        "structure rejected",
      );
      const p = rule.path;
      seen.add(p);
      if (rule.workflow !== null) {
        const proof = t.created?.[p] ?? s.created?.[p];
        requireOK(
          proof?.kind === rule.workflow &&
            proof.path === p &&
            proof.version === s.versions.create,
          "creation evidence required",
        );
      }
    }
  };
  const requirements = (t) => ({
    count: 2,
    teams: scope(t).some((p) => invoice.test(p)) ? ["leadership"] : [],
  });
  const eligible = (r, t) =>
    r !== t.author &&
    member(r, "reviewers") &&
    scope(t).every((p) => visible(p, r));
  if (op === "inbox")
    return {
      ...header(),
      requests: Object.entries(s.tasks)
        .filter(
          ([name, t]) =>
            !t.done &&
            pinned &&
            eligible(actor, t) &&
            !t.approvals.includes(actor) &&
            t.request === basis(t, name),
        )
        .map(([name, t]) => ({ task: name, candidate: t.request })),
    };
  const show = (t) => ({
    author: t.author,
    revision: t.rev,
    candidate: basis(t),
    rules: requirements(t),
    findings: t.checked === basis(t) ? t.results : undefined,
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
  if (op === "changes" || op === "review") {
    if (op === "review")
      requireOK(
        task &&
          pinned &&
          eligible(actor, task) &&
          task.request === basis(task) &&
          !task.done,
        "fresh request required",
      );
    requireOK(task && allowed(task), "task unavailable");
    return { ...header(), ...show(task) };
  }
  if (op === "template") {
    requireOK(canEdit(actor, path));
    requireOK(!invoice.test(path), "use new invoice");
    const plan = await check("create", { kind: "markdown", inputs: { path } });
    requireOK(
      Array.isArray(plan) &&
        plan.length === 1 &&
        plan[0]?.path === path &&
        safeText(plan[0].content),
      "invalid create result",
    );
    const content = plan[0].content;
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
  if (op === "team-remove") {
    requireOK(
      actor === "owner" &&
        Object.hasOwn(teams, q.team) &&
        member(q.member, q.team),
    );
    s.teams[q.team] = s.teams[q.team].filter((r) => r !== q.member);
    s.policy++;
  } else if (op === "revoke") {
    requireOK(
      actor === "owner" &&
        roles.slice(1).includes(q.member) &&
        active(q.member),
    );
    s.disabled.push(q.member);
    s.policy++;
  } else if (op === "task") {
    requireOK(member(actor, "editors"));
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
    if (op === "save" || op === "new") {
      requireOK(own);
      let plan = [{ path, content }];
      if (op === "new") {
        requireOK(
          q.kind === "invoice" &&
            typeof q.number === "string" &&
            /^[1-9][0-9]{0,8}$/.test(q.number) &&
            member(actor, "finance"),
          "invoice workflow denied",
        );
        plan = await check("create", {
          kind: q.kind,
          inputs: { number: q.number },
        });
        requireOK(
          Array.isArray(plan) &&
            plan.length > 0 &&
            plan.length <= 10 &&
            plan.some(
              (item) => item?.path === "finance/invoices/" + q.number + ".md",
            ),
          "invalid create result",
        );
      }
      for (const item of plan) {
        requireOK(
          item && canEdit(actor, item.path) && safeText(item.content),
          "invalid or unauthorized file",
        );
        const p = item.path;
        if (op === "new") {
          requireOK(!Object.hasOwn(view(task), p), "creation collision");
          task.created ??= {};
          task.created[p] = {
            kind: q.kind,
            path: p,
            version: s.versions.create,
            identity: crypto.randomUUID(),
            initial: await hash(item.content),
          };
        }
        if (!Object.hasOwn(task.base, p)) task.base[p] = s.tree[p] ?? null;
        task.edits[p] = item.content;
      }
      await layout(task);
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
      requireOK(pinned, "provider version mismatch");
      if (op === "approve" || op === "publish") {
        requireOK(q.candidate === candidate, "stale candidate");
        requireOK(task.checked === candidate, "fresh test required");
        requireOK(task.request === candidate, "fresh request required");
      }
      if (op === "approve")
        requireOK(
          eligible(actor, task) && !task.approvals.includes(actor),
          "review denied",
        );
      else requireOK(own && ["submit", "test", "publish"].includes(op));
      if (op === "publish") {
        const votes = new Set(task.approvals.filter((r) => eligible(r, task)));
        const rules = requirements(task);
        requireOK(
          votes.size >= rules.count &&
            rules.teams.every((team) =>
              [...votes].some((r) => member(r, team)),
            ),
          "two current reviews required including directory teams",
        );
      }
      await layout(task);
      const results = await check("test", {
        candidate: { id: candidate, tree: view(task), changes: task.edits },
        stage: op,
      });
      requireOK(
        Array.isArray(results) &&
          results.length > 0 &&
          results.length <= 32 &&
          results.every(
            (r) =>
              r &&
              typeof r.name === "string" &&
              r.name.length > 0 &&
              typeof r.finding === "string" &&
              r.pass === true,
          ),
        "checks failed",
      );
      if (op === "submit")
        requireOK(
          task.checked === candidate && task.request !== candidate,
          "fresh test required",
        );
      task.results = results;
      task.checked = candidate;
      if (op === "submit") {
        task.request = candidate;
        task.approvals = [];
      }
      if (op === "approve") task.approvals.push(actor);
      if (op === "publish") {
        s.tree = view(task);
        s.created = { ...s.created, ...task.created };
        s.main++;
        task.accepted = candidate;
        task.done = true;
      }
    }
  }
  s.seq++;
  s.parent = prior;
  s.events.push({
    op,
    actor,
    candidate: task ? basis(task) : undefined,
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
    if (r.candidate) c.candidate = r.candidate;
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
