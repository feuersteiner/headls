# headls design draft

headls is an open source CLI for company source management across code, documents, organizational records, and other files. Humans and agents working on their behalf are collectively called people. Work happens in isolated tasks, incorporates upstream changes continuously, and enters a shared environment through governed changes.

The CLI runs on a local machine without a server or hosting account. Adapters connect the same framework to local files, shared storage such as Google Drive, GitHub, or an optional headls hosting service. Durable history, change indexing, and governance belong to the framework; the storage provider supplies persistence and its declared access and concurrency capabilities.

This draft incorporates the cloud handoff. The Node prototype implements a subset described in [LAB.md](LAB.md). Examples here are proposed interfaces.

## Agreed requirements

- Teams grant directory access. Individual exceptions are possible. Editing, managing access and approving work are independent.
- Accepted policy selects replaceable structure, creation and testing providers. Submit and each approval require fresh, passing checks.

- People can create, read, update, and delete content according to repository, directory, and file permissions.
- Administrators manage company content and company volts. The initial requirement gives admins CRUD everywhere; how this interacts with personal volt privacy remains an open decision.
- A volt is an explicitly gated part of a repository, suitable for HR records, salaries, identity documents, and personal private content.
- Personal workspaces are subject to ordinary repository permissions. A person must explicitly create a personal volt for privacy.
- Directory policy files, such as `dir.yaml` or `dir.json`, express rules; the exact format remains open.
- Tasks isolate ongoing work. Main is incorporated continuously, without a manual branch refresh workflow.
- Named environments will include main, staging, dev, and personal environments. Their relationships are not yet fixed.
- Tasks can stack on other tasks natively.
- People without direct administrative authority submit change requests and have a manager or reviewer. Additional reviews can be requested from authorized people.
- Required checks can apply by directory, work area, file type, or other policy selectors and must pass before a change request merges.
- Agent sessions attach to the task record. Optional distillations preserve the essence of the operation.
- The model applies to both code and non-code content.
- The framework is a CLI. Rust and TypeScript are implementation candidates; neither has been selected.
- The project is open source, with an optional hosting service. The license remains to be selected.
- A repository can operate entirely on a local machine, with no remote setup.
- Storage is replaceable through adapters that securely read and write files or objects. Intended targets include local files, Google Drive, and GitHub.
- A GitHub adapter uses GitHub as a place to store headls content and records. Existing Git history is not imported, and GitHub branches and pull requests are not the headls workflow.
- The system maintains its own durable version history and change indexes, independently of the storage provider's history.

The following mechanics are proposals for discussion.

## Core objects

| Object | Meaning |
| --- | --- |
| Company | Identity, membership, administrative authority, and repository ownership. |
| Person | A human identity, permissions, manager, and review relationships. |
| Team | A named group with access grants and review responsibilities. |
| Agent delegation | Authority to act for a person, bounded by scope, actions, and expiry. |
| Repository | A namespace of content, environments, tasks, and access rules. |
| Environment | A named stream of accepted state with its own change admission rules. |
| Task | A target environment, optional parent task, authored changes, and a continuously evaluated view. |
| Change request | A proposal to integrate a task, with reviews and required checks. |
| Volt | An explicit access boundary over a region of repository content. |
| Session | An attributable record of agent activity attached to a task. |

Agents act through delegation; records identify the acting agent and represented person. Effective authority is the intersection of the person's current permissions and the delegation. An agent cannot obtain broader access merely by acting for an administrator.

## Workspaces and volts

For example, `/people/alex/` is a personal workspace with ordinary repository access rules. `/people/alex/private/` becomes a personal volt only through an explicit creation operation. `/hr/records/` can be a company volt with access granted to the HR group. A personal environment also has ordinary access rules unless content is inside a volt.

Volt identity survives path changes. Moving content out of a volt is an explicit access boundary change, requiring authority over both scopes. A rename must not silently expose private records. Whether administrators can read personal volts without an owner grant must be settled before the permission model is finalized.

Permissions cover content, history, search, diffs, previews, checks, session records, and distillations. Unauthorized readers must not discover private content through metadata or shared activity feeds. References to restricted objects do not grant access to those objects.

Directory rules inherit through the tree, subject to repository and volt constraints. A child rule cannot override a boundary the editor lacks authority to change. Editing a policy file in a task proposes a policy change; current authorized policy determines who may approve it. Exact inheritance and deny precedence remain to be specified.

Grant access once to a team. Removing a member immediately withdraws that grant. Audits should explain remaining grants. A volt always requires an explicit grant. For example, Finance editors do not automatically have approval authority. A finance directory can require two distinct approvals, including one from Leadership, plus passing tests.

## Environments

An environment is a durable named reference to accepted state. Names do not imply a pipeline: staging does not automatically inherit dev, and main does not automatically consume staging. Promotion between environments should be an explicit governed change with a selected revision and checks for the destination.

Each task targets one environment. The proposal generalizes “main is always merged” to “the target environment is always incorporated.” A task targeting main tracks main; a task targeting dev tracks dev. Whether environments themselves continuously inherit from main is a separate open decision.

Environment names carry no implicit access privilege. Content and volt permissions remain effective across all environments.

## Tasks that stay current

A task stores authored operations separately from its evaluated view. Each operation has a durable identity, allowing the system to distinguish a task's own work from inherited work. Every evaluated view is an immutable snapshot of a particular upstream basis and set of task operations.

```text
Root task view  = compose(current target environment, task operations)
Child task view = compose(current parent task view, child operations)
```

An upstream change triggers reevaluation of dependent tasks in dependency order. Compatible changes compose automatically. Conflicting edits produce explicit conflict records containing the relevant versions and affected objects; the system must not silently discard either party's work.

“Never stale” means there is no manual update or rebase step. It cannot guarantee that every concurrent change is compatible. A task is current and composable, current with conflicts, or visibly awaiting evaluation for a known upstream revision. A previous successful view can be inspected but cannot be presented as current.

Conflicts block integration. Proposed initial behavior allows work on unaffected content while conflicting objects await resolution. Binary content can be versioned without an automatic merge strategy; text or structured formats can supply richer composition adapters.

CLI operations read a pinned view ID and submit edits with revision preconditions. Otherwise a person could inspect one state and unknowingly overwrite another while an upstream update is being incorporated.

In a local repository, commands incorporate current local environment state before operating. With a remote adapter, synchronization discovers upstream changes and reevaluates tasks automatically. Offline operation uses the latest known state and reports that remote freshness is unknown. “Never stale” removes manual branch maintenance; it does not imply knowledge of changes on an unreachable machine.

## Native task stacks

The initial proposal allows one parent per task, forming an acyclic tree. Every task in a stack shares a repository and target environment. A child inherits the parent's current view and adds its own operations. Inherited content remains subject to the reader's permissions.

```text
main → Task A → Task B → Task C
```

A change request for B shows B's own contribution against A, while checks evaluate the complete candidate state. A changes automatically propagate through B and C. Conflicts in A block a clean evaluation downstream; downstream tasks must expose that dependency.

Tasks merge in dependency order through separate change requests by default. After A merges, B tracks the updated environment directly. Integration records identify which operations are already accepted so A's work is not applied twice. B and C are reevaluated and revalidated. Resolving conflicts during A's integration must also be reflected in those records.

Canceling a parent does not silently accept, discard, or transplant its work. Descendants are blocked until the parent is restored or they are explicitly reparented with a reviewable diff. Atomic integration of an entire stack remains an optional future capability.

## Workflow hooks

Accepted policy pins provider versions. Only headls can change records or grant access. Adapters receive authorized inputs. Missing providers, timeouts, invalid responses and changes while testing must prevent publication.

| Hook | Decision | Possible adapter |
| --- | --- | --- |
| structure({ tree, changes }) | Decide permitted paths, rejection reasons and required creation workflow per destination. | contextrie |
| create({ kind, inputs }) | Plan paths and contents for one or more new files. | agent-recipes |
| test({ candidate, stage }) | Evaluate a fixed, read-only candidate and return individual findings and pass/fail results. | agentests |

These integrations are proposals. For invoice 1042, the creation plan might target finance/invoices/1042.md. Check authority, layout, file identities and collisions across the whole plan. Record creation evidence with all files atomically. Reject manual creation where policy requires that evidence. Revalidate the resulting tree on save and submission. Moves, restores and promotions must satisfy the same destination rules. A path with no required workflow needs no creation evidence.

## Change requests and checks

The candidate identifies its task, revision, target, parent evaluation where applicable, policy and provider versions. Submit runs tests before placing a request in an inbox. Review shows the exact candidate and findings. Approval runs tests again. Recording evidence requires rechecking the current basis and actor after checks finish. Publication validates all affected directories, current membership, delegation, passing results and distinct eligible reviews in the same atomic transition. A changed candidate needs fresh tests, submission and approvals.

A change request binds a task to a target environment and records its author, required reviewers, requested reviewers, approvals, and check results. Manager relationships can provide default reviewers, but an actual approval requires current authority over the affected scope. Cross-area changes may require several authorized reviewers.

Checks can validate schemas, links, code, data integrity, required fields, content rules, or other domain constraints. The governing policy determines required checks; task-local edits to that policy cannot waive existing requirements before approval.

Each evaluation records the target revision, task revision, parent evaluation when present, and governing policy version. Approvals and check results bind to that exact candidate. Initially, any change to this basis requires fresh approvals and checks. Reusing unaffected evidence is a later optimization with explicit dependency tracking.

Integration atomically verifies that the approved candidate still matches the current target and policy. If either changed, reevaluation replaces the candidate before integration proceeds. Review authorization and agent delegation are checked again at integration time.

Check execution has explicit authority. Proposed check code cannot acquire unrestricted credentials from the environment. Results and logs inherit restrictions from their inputs so a check cannot publish private volt data into a public CR. Administrative bypass rules remain to be defined.

## Sessions and distillations

Session records identify the represented person, agent, delegation, task, observed view IDs, and resulting operations. Sessions may span several task evaluations; each operation records its actual basis. Raw credentials should not enter session records.

A distillation is an optional derived record describing intent, material decisions, changes, and validation, with links to source evidence. It inherits source access restrictions. Generating a distillation does not itself delete original evidence; retention is a separate policy decision.

## CLI and core API shape

The primary public interface is `headls`. Commands call an in-process core API; an HTTP service is not required. Agent integrations use the same commands with structured input and `--json` output. Command names below are proposals.

| Purpose | Proposed commands |
| --- | --- |
| Local or remote | create company, join LOCATION --adapter github, remote add origin --adapter drive --location ID |
| People and teams | people, invite alex@example.org, team create finance, team add finance alex, team remove finance alex, teams |
| Access and auditing | access ./finance @finance edit, request access ./finance, access alex, lock PATH, unlock PATH |
| Directory requirements | require ./finance approval @leadership, require ./finance approvals 2, require ./finance checks |
| Work | tasks, work billing, new invoice --number 1042, changes, save MESSAGE, assign alex, pause, cancel |
| Conflicts and recovery | conflicts, resolve ID, history PATH, undo, restore PATH --from REV |
| Review | submit, inbox, requests, review 42, comment 42@7 MESSAGE, return 42@7, reject 42@7, approve 42@7, publish 42@7 |
| Environments | environments, environment create staging --from main, promote staging@7 --to main |
| Agents | delegate AGENT --task billing --allow edit --until TIME, sessions, session attach FILE, session distill ID |

Use view, edit or manage for grants, none for a denial and inherit to remove an override. Return asks for more work and reject closes a request. Recovery produces new work with retained history. Promotion proposes work against destination rules. Both reviewers inspect and approve the same invoice revision before the author publishes it.

Stable IDs identify resources independently of paths and display names. The core API exposes operations such as `createTask`, `applyOperations`, `evaluateTask`, `submitReview`, and `integrateChangeRequest`. Mutation contracts need idempotency keys and expected revisions. Operation batches require per-object authorization, with no partial application when one operation fails.

Local commands perform evaluation and checks as needed. An optional `headls watch` process can react to filesystem or remote changes while running; correctness must not depend on an always-on daemon. Synchronization refreshes authorization before publishing shared state. Offline edits and reviews remain proposals until their authority is validated against the current published state.

## Portable history and indexes

The proposed durable format contains immutable content objects, snapshots with ancestry, authored operations, policies, task and CR records, reviews, check evidence, session references, and integration records. Working files and local indexes are materialized views of those records. A complete repository export includes every record needed to reconstruct its history within the exporter's authorized scope.

An initial layout could use `.headls/` for repository configuration, object references, and disposable local caches. Physical object placement belongs to the adapter. Caches and change indexes must be rebuildable; a local database may accelerate path history, diffs, dependency tracking, and search without becoming the only copy of authoritative state. Private indexes follow volt access boundaries.

headls records its own revisions, ancestry, authorship, messages, and change indexes. Tasks, policies, reviews, and sessions are native records in that history. Existing Git history is not adopted; the native history format remains to be specified.

The framework stores historical versions as retained objects, independently of the provider's own file revision history. Google Drive documents that older blob revisions can be purged and revision listings can be incomplete; this makes provider revision history unsuitable as the sole headls history store. [Google Drive revision documentation](https://developers.google.com/workspace/drive/api/guides/manage-revisions).

Changing adapters copies authorized durable objects and refs, verifies integrity and completeness, and rebuilds local indexes. Format versioning and migration rules belong to headls, so changing hosts does not change repository semantics.

## Storage adapter contract

Adapters handle authentication, durable byte transfer, object lookup, publication, and provider-specific identifiers. Identity, volt semantics, task composition, CR rules, and history validation remain in the core. Listing and change notifications are useful capabilities; reachable objects can also be discovered through stored manifests.

| Primitive | Required behavior |
| --- | --- |
| `capabilities()` | Declare access isolation, consistency, conditional publication, and optional change notifications. |
| `readObject(scope, id)` | Return authorized stored bytes or a missing-object result. |
| `writeObject(scope, id, bytes)` | Idempotently store an immutable object and report durable completion. |
| `readHead(repo)` | Return the published state root and a concurrency token. |
| `publishHead(repo, expectedToken, newRoot)` | Publish only against the expected state, or report a conflict. |

Integration first writes and verifies every object reachable from a candidate, then publishes one root referencing the snapshot, approvals, policy basis, integration records, and audit event. The root update is the logical acceptance point. Interrupted uploads leave unreachable objects that can be cleaned up later; readers retry incomplete reads rather than treating missing content as an empty repository.

A read/write filesystem abstraction alone does not provide safe concurrent publication. An adapter must implement conditional publication with appropriate consistency guarantees, or explicitly limit the shared repository to a single publisher. A last-write-wins replacement of a shared head file is not a valid concurrent implementation. A local publisher can run on a person's machine; no hosted coordinator is required for local use. Multiwriter Drive support requires a proven publication mechanism rather than an assumption about folder synchronization.

Adapter capability checks must reject unsupported operating modes. Shared-storage locking, crash recovery, and multiwriter publication need adapter conformance tests before implementation claims them. The local adapter can use local locking and atomic replacement; these guarantees must not be assumed to extend to a cloud-synced folder.

## Security with replaceable storage

Authorization cannot rely on an untrusted CLI voluntarily obeying `dir.yaml`. Proposed shared records are signed by identified people or delegated agents, and the core validates permissions, approvals, and policy transitions before accepting a published state. Storage credentials alone do not confer headls authority. Provider access controls still matter for preventing raw deletion or corruption; signatures detect unauthorized changes but do not provide availability.

Volt content, private manifests, session evidence, and indexes need encryption or independently enforced storage isolation before reaching a storage location readable by people outside that volt. A company-readable Git tree must never contain personal volt plaintext. Encryption keys stay separate from shared repository bytes, with authorized key distribution handled independently of provider credentials. Selecting encryption, key recovery, revocation, and administrative access rules remains a separate design step.

Local operation uses the same policy and history model, with OS access controls and locally held identity keys. Secure sharing must not depend on every user running an unmodified client. A storage provider is trusted only for the capabilities its adapter explicitly declares.

## GitHub storage adapter

The GitHub adapter implements the same storage contract as the local and Drive adapters. A designated GitHub repository stores headls content objects, history, manifests, policies, and other durable records. The CLI supplies the workflow and interprets the stored state.

headls owns its revisions, environments, tasks, stacks, change requests, and reviews. The adapter does not import existing Git history or map headls tasks and change requests to GitHub branches and pull requests. Any Git commits or refs used internally by the adapter are storage bookkeeping.

The adapter must implement secure object access and safe publication under the shared adapter contract. Restricted volts require isolated or encrypted storage. Changes made directly to the backing storage are validated as storage integrity and authorization events before the core accepts them.

## Proposed system boundaries

The CLI embeds identity and delegation validation, policy evaluation, history and content storage, task composition, dependency evaluation, checks, and session recording. These are local modules, with durable state accessed through the adapter contract. Commands perform necessary work on demand and can reconstruct pending reevaluations from published revisions after a restart.

The optional hosting service supplies a managed adapter and conveniences such as continuous synchronization, check execution, and shared availability. It uses the same repository format and governance rules. Core workflows, history, and migration remain available without a service account. Implementation language, composition algorithms, encryption and key ownership, and retention require later design passes.

## Decisions still open

1. Does administrator CRUD include reading personal volts, or must their owners grant access?
2. Do dev, staging, and personal environments also continuously inherit main, or are they independent streams with explicit promotion?
3. Which directory policy syntax, inheritance rules, and file security flags form the initial contract?
4. Which administrative operations may bypass change requests or required checks, and how is that authority granted?
5. Which native format should headls use for history, records, and indexes?
6. What publication protocol enables safe multiwriter operation for each storage adapter?
7. Which Rust or TypeScript implementation and open source license best fit the agreed format and adapter contract?
