# Prototype contract

## Supported operations

- `remote add origin URL` records the hosted HTTPS origin or an explicit 127.0.0.1 HTTP port in a new directory. Without it, `init [repo]` creates a SQLite database there. `join INVITATION` validates the matching origin and per-role key. Embedded invitations refer to an absolute database path on the same machine. Only open trusted invitations.
- `status` returns the current root, main revision, policy number and visible paths and tasks. `read PATH [TASK]` sees accepted content or an active task overlay. `task NAME` creates a task. Names begin with a lowercase letter, then lowercase letters, digits or hyphens, at most 30 characters.
- `work TASK PATH [--new]` pins a root and creates one editable draft. `save` records its contents, preserving the file. If another write intervenes, `abandon` detaches the draft without deleting it. Reopen current work and reconcile manually. Changes to other clients never overwrite drafts.
- `changes TASK` inspects authored contents, current candidate, conflicts and evidence. `test TASK` records a successful evaluation. `submit TASK` opens a request. Each reviewer runs changes immediately before `approve TASK`. The author runs changes immediately before `publish TASK`. A stale root requires inspecting the new revision. A changed basis requires a new test, request and reviews.
- `revoke MEMBER` disables a non-owner and advances policy. `cleanup REPO` atomically deletes all snapshots of that synthetic repo, with owner authorization and current root. Create another repo to reset roles. No remote deletion runs on client exit.

## Authority and hooks

Owner can provision, revoke and clean up. Alex and Bea are the editing team. Cam and Dan are both required reviewers and cannot author. Guest can read ordinary material. Only Alex, Cam and Dan can see volt content through the API. Only Alex edits it. Roles are lowercase on disk. Init generates random capability keys, stores only their digests on the server and writes reusable invitations locally. No client-supplied actor or test result grants authority. An owner controlling all invitations can simulate all roles. The authenticated Sites gateway is the outer boundary, with an independent capability per synthetic actor. Local SQLite trusts filesystem access. Loopback HTTP is for a trusted machine only.

## Version 0.2 workflows

Start a fresh local or loopback repository. Version 0.1 snapshots lack provider pins and need a new repository to use these workflows. The earlier private Site still serves 0.1. No upgrade or migration has been applied there.

- Alex is a Finance editor. Use `new billing invoice 1042` after `task billing`. The server plans finance/invoices/1042.md and records its identity, path, workflow version and initial content digest. A direct save cannot invent that evidence. The built-in recipe emits one file. A replacement may emit up to ten, with all authorization and collision checks performed before persistence.
- `inbox` lists pending eligible reviews. `review billing` shows current findings, changes, requirements and an exact candidate such as billing@1-HEX. Pass the entire value to approve or publish after inspection. The task-name shorthand sends the locally pinned candidate too. The author inspects with changes. The general changes command also allows authorized collaborators to inspect unsubmitted drafts. It does not create an inbox request.
- All directories require two distinct active reviewers. Any invoice in a mixed task additionally requires a Leadership reviewer. Dan starts in Leadership. Owner can use `team remove leadership dan` to test loss of that grant without revoking ordinary review access. The other fixed teams are finance, editors and reviewers. Removal advances policy, invalidating pending evidence. There is no add command yet.

Trusted server code calls `handle(request, db, hooks)` in core.mjs. Supply trusted asynchronous or synchronous functions and a versions object with structure, create and test identifiers. Init pins that object. Use a fresh repository when changing provider versions. Arguments are cloned and frozen. Only trusted providers authorized for the complete tree may be installed. A 1500 ms timeout rejects a pending promise. It cannot preempt synchronous code or sandbox providers.

| Hook | Required result |
| --- | --- |
| structure({tree, changes}) | An array with exactly one decision per resulting path, including path, allowed, workflow (null or kind) and a reason. Acceptance requires every path allowed and matching evidence where governed. |
| create({kind, inputs}) | An array of path and content records. Markdown is an optional template for docs and volt. A numeric invoice requires the invoice workflow. |
| test({candidate, stage}) | A nonempty array of name, pass and finding records. Candidate contains id, tree and changes. Stages are test, submit, approve and publish. The default requires a heading and excludes FAIL in every file. |

The pinned label combines task name and revision with a digest of repository instance, target main, policy and provider versions. The API requires that exact candidate on approve and publish in addition to the root precondition. New edits invalidate prior votes. A failed hook leaves no new evidence. Only the last passing findings are shown. Self-review and duplicate votes are denied. Failed or timed-out checks never advance the requested transition.

## Publication and limits

POST JSON to /v1 with repo, key, op, expected (digest on mutations, null at creation) and operation arguments. The trusted handler loads the latest snapshot, verifies its digest and derives the actor. A candidate is scoped to the task and binds main revision, policy version and task revision. Every save increments that revision. Compatible upstream changes compose on read. A changed base value at an authored path blocks integration. Start a new task and reconcile explicitly after a conflict. Policy updates invalidate existing evidence. Required checks run again before request, approval and publish.

Each roots row is an immutable JSON object with inline blobs, tasks, policy, evidence, audit events and predecessor digest. One conditional SQL insert selects only if the previous digest is still the tip. The primary key also excludes duplicate sequence numbers. No new main content becomes visible separately from its evidence. A failed operation does not insert a row. A transport timeout can leave the outcome unknown. Inspect status and changes before retrying. This design serializes unrelated writes and copies the full snapshot on each transition. It limits each text to 8192 UTF-16 units and the snapshot to under 180000. D1 uses schema.sql as the first migration and core.mjs as the Worker module with binding DB.

The demo lacks encryption, tamper-proof history, confidential metadata isolation, general team administration, delegation, configurable policy files, personal volts, stacks, multiple environments, offline sync, binary files, deletion/rename of individual files, automated resolution, external hook runners, sessions and export. Personal volt versus admin policy remains unresolved. Directory grants and initial teams are fixed. Provider changes require a fresh lab repository. GitHub, Drive and production hosting adapters are deferred. Never store real company records.
