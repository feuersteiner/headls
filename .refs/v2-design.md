# headls design specification

## Principles

### Company as code

Coding agents took off because software engineers had already built the factory. The rest of the company still runs on scattered documents and institutional knowledge. headls brings that same factory to every department by expressing the company's operating model in text people can read and machines can enforce.

### Batteries and a cold fusion reactor included

Whatever agents, harnesses and workflows you choose, headls provides the building blocks and guardrails to build your company loop without descending into connector hell or paying for every seat in every tool until the end of time.

### Human-led and agent-native

Scale AI in a zero-trust environment you can trust. People define the boundaries of autonomy, agents operate within them, and every action is authorized, attributable and recoverable.

### Tinker with the engine as it runs

Refine how your company operates while headls manages the loop for you, from task coordination and workflow automation to continuous integration and review, leaving you free to exercise judgment and taste.

### We are and will stay out of the way

headls should give people the greatest possible freedom with the fewest possible primitives.
We will keep simplifying how they fit together until people only have to make choices that matter to the work. be implicit where you can without being verbose, convention over configuration and use business-friendly naming conventions.

## First release

In v1, two people can [work locally through task review and merge](open-questions.md#first-release-test).
Remote collaboration and sync, direct changes, AI impact assessment and stacked tasks come later.

Publish the headls primitives on npm. The CLI imports them to manage tasks, changes and reviews.
The primitives check permissions on every action and enforce the rules in `.config.headls`.
They block changes that fail required tests and merges that lack required approvals.
A future server can import the same primitives without running the CLI.

## Domain model

```mermaid
flowchart TB
    subgraph org["🏢 Organization"]
        direction TB
        owner["👤 Owner"]
        member["👤 Team member"]
        iam["🛡️ IAM"]

        owner -->|Edits| iam
        owner -->|Delegated work| ownerAgents["🤖 Owner’s agents"]
        member -->|Delegated work| memberAgents["🤖 Member’s agents"]
        member -->|Edits| iam
        ownerAgents & memberAgents -->|Use the delegating person’s identity| iam

        iam -->|Authorized edits| hooks["⚙️ Hooks"]
        hooks -->|Validated edits| change["📝 Change"]
        change -->|Author and diff| history["🕒 History"]
        change -->|Direct change| files["📁 Files"]
        change -->|Task change| task["📋 Task"]
        task -->|Merged changes| files
        task -->|Review request| review["💬 Review"]
        review -->|Decision| task
    end

    style org fill:transparent,stroke:#8495ad,stroke-dasharray:6 4
    classDef human fill:#e7f2fe,stroke:#1d66aa,color:#163e68
    classDef agent fill:#fff3e5,stroke:#b85b13,color:#733800
    classDef resource fill:#edf3f8,stroke:#657b96,color:#253d57
    classDef control fill:#f3edff,stroke:#7154ad,color:#422381
    class owner,member human
    class ownerAgents,memberAgents agent
    class iam,hooks control
    class change,files,task,review,history resource
```

## IAM

### People, agents and teams

A **person** can act directly or delegate work to agents. People can receive access individually or through team membership.

By default, a person and their **agent** share one identity in the CLI.
People set the limits of a task. Agents work independently within those limits.
headls checks the person’s current permissions and the directory and task rules on every action.
Separate agent identities and permissions are deferred to the cloud service.

A **team** groups people who share access to resources. For example, the finance team can own the payroll directory while a separate grant lets the CEO read it without joining the team.

### Identity

A repository without a remote works offline. The CLI reads the person’s GitHub username
from `headls.user` in `.git/config` and matches it to an ID in `.people.headls`.
Anyone who can edit that setting can claim another person’s ID.

With a remote, the server issues each person a bearer token tied to their ID.
The CLI stores the token in the operating system’s keychain.
The server checks current team membership in `.people.headls` and permissions in `.config.headls` on every action.

### Permissions and inheritance

A **grant** gives a person or team access to files or directories.
Use a person’s ID directly (`sam`) and prefix team IDs with `team/` (`team/engineering`).

- `path` uses a glob pattern to match files or directories.
- `access` sets what the person or team can do.
  - `read` lets them view content.
  - `write` includes `read` and lets them create, edit and delete content.
  - `admin` includes `write` and lets them manage permissions and rules within the grant’s scope.
  - `owner` is `admin` access to the organization’s root directory.
- `scope` always includes the matched path. `self` covers only that path.
  `children` adds its immediate children. `tree` extends access to every depth.

An organization is the repository’s root directory. Its creator gets `owner` access.
An `admin` grant on `finance` gives no authority over `sales`.

By default, `exclusive` is `false`. A directory adds its own permissions to those it inherits.
Set `exclusive: true` in the directory’s `.config.headls` to stop inheriting permissions, including `admin`.
Subdirectories inherit from that directory as usual. Inherited tests and review requirements still apply.

`finance/payroll/.config.headls`

```yaml
exclusive: true

permissions:
  admin: [lee]
```

Only Lee can read, edit or manage payroll.
Sam administers `finance`, but headls denies Sam access to `finance/payroll`.

### Revocation

When a person loses access, their agents lose it immediately, even during an active task.
Each local headls instance verifies the revocation and checks which permissions remain.
It blocks access to content the person can no longer read.

headls isolates unsynced edits from the person and their agents, even if the device is offline.
It purges local copies only after confirming that authorized members can recover the work elsewhere.

## Tasks and changes

A **task** describes the work, who owns it, who reviews it and which tests it must pass.
A task can hold several changes. They stay separate until the task merges.
Meanwhile, headls keeps the task up to date as the organization accepts other changes.

A **change** groups edits into a single history entry.
It has a title, a list of files and an author.
When Sam or Sam’s agent records a change, history lists Sam as the author.
Use `--agent` and `--model` to record which agent and model did the work.
Only edits to the selected files go into the change. Other edits stay pending.
All applicable checks must pass before headls records it.

People and agents with `write` access can record low-impact changes without a task.
An `admin` sets the threshold. AI assesses related edits together, including their effects on other files.
If the combined impact reaches the threshold or remains uncertain, headls requires a task.

When one task depends on another, the two form a **stack**.
For example, billing must support euros before the store can accept them.
Reviewers can assess both tasks in parallel, but the billing task merges first.

## Workflow

1. The **creator** assigns the `task`, names the **reviewers** and sets `acceptance tests`. New tasks start in `todo`.
2. The **task owner** or their **agent** starts work (`doing`), edits the files and resolves conflicts.
3. **headls** records each `change` only after the required `checks` pass.
4. The **task owner** requests review once the `task` passes all applicable `checks`, moving it from `doing` to `review`.
5. **Reviewers** approve the `task` or send it back to `doing`.
6. **headls** merges approved `tasks` in dependency order and skips closed ones.

Test results and approvals expire only when an edit affects the work under review.
The task returns to `doing` while headls reruns the required tests and requests a fresh review.
Once the tests pass and the required reviewers approve, merging moves the task from `review` to `done`.
Unrelated edits leave both results and approvals intact.

Any active task can be `closed` without merging. Both `closed` and `done` are terminal.

## Automation

Directories inherit `hooks` from their parents. **headls** runs the applicable hooks in order.

1. The `creator` hook creates new files from the required `recipe`.
2. The `organizer` hook rejects structural violations and suggests fixes for the **author**.
3. The `test` hooks check organization rules, directory rules and `task` acceptance criteria.

When a directory requires a `recipe`, **headls** rejects manual creation and moves into that directory.
An admin lists the directory’s test hooks in `.config.headls`.
The task creator adds acceptance tests specific to the work.
Both sets of tests add to inherited tests. Expensive tests can run on demand.

Tests run in an isolated CI environment and can read every file in the repository.
Any edits they make stay in that environment.

**headls** stops at the first failure and leaves edits unrecorded.
All applicable tests must pass before **headls** records a `change` or accepts a `review` request.

When a task removes a required test, headls automatically requires approval from an admin
of the directory that defined it. The author can record changes and request review
without passing that test. All other tests and review requirements still apply.
headls verifies the reviewer’s admin access and requires their approval before merging the task.
The test stays in force for other tasks until the removal merges.

### Tools

headls is the project’s package manager. Teams list tools and name scripts in the root `.config.headls`.
headls uses Bun to resolve and install packages and keeps generated files like `package.json` inside `.headls/`.

For example, an editor can use `headls run check-copy` to check a draft.
Before recording a change, headls reads the required tests from `.config.headls`.
If the list includes `check-copy`, headls runs that same script and blocks the change until it passes.

## Storage

An `organization` is a directory of files. The primitives read and write files through a shared storage interface.
In v1, a local adapter reads and writes files directly on disk. Support for line diffs is optional.

### Remote storage after v1

For a remote `origin`, an adapter reads and writes the same files through an HTTP API.
The HTTP protocol is open. Lastware sells a server that implements it and supports tokens.

By default, **headls** syncs changes in both directions in the background.
If the remote becomes unreachable, unsynced changes stay on the device.
When the connection returns, **headls** rechecks permissions before resuming sync.

The remote `origin` has the ultimate authority.

## CLI

Most commands follow `headls <entity> <verb> [arguments] [flags]`.
Packages and scripts use `install`, `uninstall` and `run` directly after `headls`.
**headls** checks the caller’s permissions on every request.

All entities use the same verbs for the operations they support.
Use `add` to create, `list` to browse, `show` to inspect, `update` to edit and `remove` to delete.

Use `--help` at any level and `--json` for machine-readable output.
**headls** writes results to `stdout` and errors to `stderr`.
It exits with `0` on success, `1` on failure and `2` for invalid arguments.

### Start an organization

`headls init` starts a local organization in the current directory without asking for a remote.
After v1, `headls init --remote <url>` will set the remote for a shared organization.

headls creates `.headls/` for internal data,
adds the creator to `.people.headls` and grants them admin access in the root `.config.headls`.
Running `headls init` again preserves the existing files and permissions.

For local setup, headls reuses the GitHub username in `headls.user`.
If it’s missing, headls asks once and saves the answer in `.git/config`.
Press Enter to use the display name suggested from Git’s `user.name`.

```console
$ headls init
GitHub username? alex
Display name? (Alex Morgan)

Organization created.
```

`.people.headls`

```yaml
people:
  alex:
    name: Alex Morgan
```

`.config.headls`

```yaml
permissions:
  admin: [alex]
```

### Packages and scripts

Run either form of `headls install` from any directory in the project.
headls keeps Bun’s generated files inside `.headls/`.

- Anyone can run `headls install` to install all tools listed in the root `.config.headls`.
  The tool list stays unchanged.
- `headls install <package>` installs a package and adds it to the root `.config.headls`.
  Adding a new tool requires admin access at the root. For example, `headls install agentests` adds Agentests.
- `headls uninstall <package>` requires admin access at the root.
  For example, `headls uninstall agentests` removes Agentests and its entry in the root `.config.headls`.
  Scripts and required tests stay in place. If a required test can no longer run,
  headls blocks changes that depend on it until the test passes.
- `headls run <script>` looks up the script in the root `.config.headls` and runs it
  in the current directory with the caller’s permissions. It forwards any additional arguments to the script.
  For example, `headls run check-copy draft.md` passes `draft.md` to `check-copy`.
  If the team requires that check, headls still runs it independently in CI.

### Tasks

- `headls task add "Accept euros"` creates a task and returns its ID. Only the title is required.
  The creator owns the task by default. Use `--owner alex` to assign it to Alex.
  headls converts the title to kebab-case, giving `accept-euros`. Only if that ID is taken
  does headls append a random number, such as `accept-euros-734`, to find an available ID.
  To choose the ID, run `headls task add "Accept euros" --id 42`.
  Use `--reviewer sam` and `--test euro-checkout` to add a reviewer and an acceptance test.
  headls still enforces the rules of every directory the task touches.
- `headls task list` shows open tasks the caller can see, newest first.
  Use `--mine` to limit the list to tasks the caller owns.
  `--open` includes `todo`, `doing` and `review`, `--closed` shows tasks closed without merging,
  and `--done` shows merged tasks. Combine `--mine` with a status, as in `headls task list --mine --done`.
- `headls task show <id>` shows the task’s title, status, owner, changes, test results and outstanding approvals.
  For example, `headls task show accept-euros` shows whose approval is still needed.
  headls checks the caller’s current permissions for both plain text and `--json` output.
- `headls task close 42` closes the task without merging.

### Changes

For `headls change add`, give the title followed by one or more file paths.

- `headls change add "Show euro prices" checkout.ts prices.ts --task 42` adds both files to the change on task `42`.
- `headls change add "Fix a typo" faq.md --direct` saves only the edits to `faq.md`.
- `headls change add "Update prices" prices.ts --task 42 --agent codex --model gpt-astra-6.3`
  records the agent and model alongside the author.

### Reviewers

- `headls reviewer add lee --task 42` adds Lee as another reviewer.

### Checks

- `headls check run --task 42` runs the applicable checks on demand.

### Reviews

- `headls review request 42` requests review once all checks pass.
- `headls review approve 42` approves the task.
- `headls review reject 42` returns it for revision.

## Deferred to the System of Record package

- **Files as a database.** **headls** versions a customer list as a file.
  The System of Record package will let people and agents query and update individual customer records.
- **Communication** will cover public and private channels under the same grants as files.
  Private channels can include teams or custom groups.
  Direct messages stay private to the two participants.
