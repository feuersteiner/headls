# Prototype contract

## Supported operations

- `remote add origin URL` records the hosted HTTPS origin or an explicit 127.0.0.1 HTTP port in a new directory. Without it, `init [repo]` creates a SQLite database there. `join INVITATION` validates the matching origin and per-role key. Embedded invitations refer to an absolute database path on the same machine. Only open trusted invitations.
- `status` returns the current root, main revision, policy number and visible paths and tasks. `read PATH [TASK]` sees accepted content or an active task overlay. `task NAME` creates a task. Names begin with a lowercase letter, then lowercase letters, digits or hyphens, at most 30 characters.
- `work TASK PATH [--new]` pins a root and creates one editable draft. `save` records its contents, preserving the file. If another write intervenes, `abandon` detaches the draft without deleting it. Reopen current work and reconcile manually. Changes to other clients never overwrite drafts.
- `changes TASK` inspects authored contents, current candidate, conflicts and evidence. `test TASK` records a successful evaluation. `submit TASK` opens a request. Each reviewer runs changes immediately before `approve TASK`. The author runs changes immediately before `publish TASK`. A stale root requires inspecting the new revision. A changed basis requires a new test, request and reviews.
- `revoke MEMBER` disables a non-owner and advances policy. `cleanup REPO` atomically deletes all snapshots of that synthetic repo, with owner authorization and current root. Create another repo to reset roles. No remote deletion runs on client exit.

## Authority and hooks

Owner can provision, revoke and clean up. Alex and Bea are the editing team. Cam and Dan are both required reviewers and cannot author. Guest can read ordinary material. Only Alex, Cam and Dan can see volt content through the API. Only Alex edits it. Roles are lowercase on disk. Init generates random capability keys, stores only their digests on the server and writes reusable invitations locally. No client-supplied actor or test result grants authority. An owner controlling all invitations can simulate all roles. The authenticated Sites gateway is the outer boundary, with an independent capability per synthetic actor. Local SQLite trusts filesystem access. Loopback HTTP is for a trusted machine only.

Trusted server code calls `handle(request, db, hooks)` in core.mjs. Supply a complete replacement object or override fields of defaults in trusted host code. Functions may be async. Missing hooks when needed, thrown errors, and non-true check responses fail closed. No task can supply executable code.

| Hook | Contract and default |
| --- | --- |
| structure(path) | Return true to accept a path within the fixed permission boundary. One Markdown filename of lowercase alphanumerics, underscores or hyphens under docs/ or volt/. The first character must be alphanumeric. |
| create(path) | Return initial text for a new draft. Default is a heading derived from the basename. This is a template, never a permission grant. |
| test(tree) | Return true only if the full candidate passes. Each text must start with a level-one heading and exclude FAIL. Treat inputs as confidential and immutable. No shell is invoked. |

## Publication and limits

POST JSON to /v1 with repo, key, op, expected (digest on mutations, null at creation) and operation arguments. The trusted handler loads the latest snapshot, verifies its digest and derives the actor. A candidate is scoped to the task and binds main revision, policy version and task revision. Every save increments that revision. Compatible upstream changes compose on read. A changed base value at an authored path blocks integration. Start a new task and reconcile explicitly after a conflict. Policy updates invalidate existing evidence. Required checks run again before request, approval and publish.

Each roots row is an immutable JSON object with inline blobs, tasks, policy, evidence, audit events and predecessor digest. One conditional SQL insert selects only if the previous digest is still the tip. The primary key also excludes duplicate sequence numbers. No new main content becomes visible separately from its evidence. A failed operation does not insert a row. A transport timeout can leave the outcome unknown. Inspect status and changes before retrying. This design serializes unrelated writes and copies the full snapshot on each transition. It limits each text to 8192 UTF-16 units and the snapshot to under 180000. D1 uses schema.sql as the first migration and core.mjs as the Worker module with binding DB.

The demo lacks encryption, tamper-proof history, confidential metadata isolation, real team administration, delegation, configurable policy files, personal volts, stacks, multiple environments, offline sync, binary files, deletion/rename of individual files, automated resolution, external hook runners, sessions and export. Personal volt versus admin policy remains unresolved. Directory grants are fixed. Provider changes require a fresh lab repository. GitHub, Drive and production hosting adapters are deferred. Never store real company records.
