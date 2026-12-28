# headls implementation milestones (working draft)

## Before implementation

Start with [how admins define rules](agent-disambigugation.md#open-questions).
Should all rules live in one file at the root, or can directories add their own?

### 1. Design the configuration files

Decide where configuration files live, which format they use and who can edit them.
Decide which rules a directory can override and how headls reports invalid configuration.
Show one valid example and one invalid override using [finance and payroll](agent-design-doc.md#permissions-and-inheritance).
Decide which rules govern a change to the configuration itself.

### 2. Define how hooks run

For each [hook](agent-design-doc.md#automation), specify what triggers it, what it receives and what it returns.
Define whose permissions it uses, how it runs in isolation and what happens on timeout or failure.

- `creator` runs the required recipe. Moving a file into the directory cannot bypass it.
- `organizer` rejects structural violations and suggests fixes for the author.
- `test` runs all applicable checks, including inherited checks and task acceptance tests.

### 3. Check the design with TLA+ and TLC

Model the rules in TLA+. Use TLC to explore small, finite scenarios where actions overlap.
Start with a change that tries to disable the check it must pass.

- An agent never exceeds the permissions of the person it represents.
- An expired approval cannot authorize a merge.
- Concurrent edits cannot bypass required checks.
- Revoking access never destroys the only copy of unsynced work.
- Reconnecting clients cannot override the remote origin’s decisions.

Save any sequence that breaks a rule and turn it into a regression test.

## Implementation

Test each implementation milestone through the [CLI](agent-design-doc.md#cli) with plain text and `--json`.
Check the output, error messages and exit codes.

The [System of Record package](agent-design-doc.md#deferred-to-the-system-of-record-package) will cover database operations on files and communication.

### 1. Save a change locally

Create a local organization. Give its creator `owner` access to the root directory.
Edit `faq.md` and `prices.md`, then run `headls change add "Fix a typo" faq.md --direct`.
Reopen the organization. History shows the title, author and only the edit to `faq.md`.
The edit to `prices.md` is still pending.

### 2. Limit what people and agents can do

Apply the grants from the configuration file. Give Alex access to `finance` through a team.
Restrict Alex’s agent to `finance/reports`. Alex can edit `finance/budget.md` but the agent cannot.
Neither can read the hidden `finance/payroll` directory without an explicit grant.

### 3. Keep unfinished work in a task

Create “Accept euros” with Alex as owner, Sam as reviewer and `euro-checkout` as the test.
Save two changes to the task. Alex sees both while the store still shows the original prices.
Close a second task and confirm that none of its changes reach the store.

### 4. Enforce the rules before saving work

Run the creator, organizer and test hooks in order. Stop at the first failure.
Block attempts to bypass a required recipe by moving a file into the directory.
When an inherited test fails, block both `change add` and `review request`.
The edits stay pending and history stays unchanged.

### 5. Review and merge a task

Sam rejects the task. Alex’s agent fixes it. Alex cannot approve the fix by default.
Require two reviewers. After Sam approves, change a dependency and verify that Sam’s approval expires.
An unrelated edit leaves approvals intact. Merge once both reviewers approve the current work.

### 6. Enforce the threshold for direct changes

Have AI apply the admin’s rule across related edits and file references.
A typo fix can go through `--direct`. Splitting a price change into smaller edits
must still trigger a task if their combined impact reaches the threshold.
When AI is unsure, require a task.

### 7. Keep dependent tasks up to date

Review billing and checkout in parallel. Verify that billing merges first.
Bring accepted changes into checkout automatically and flag unresolved conflicts for the owner.
Close the middle task in a three-task stack. The last task should now depend on the first.

### 8. Sync with a remote origin

Sync two devices in both directions over the [open HTTP protocol](agent-design-doc.md#storage).
Edit a file offline. On reconnect, check permissions before resuming background sync.
Verify that both devices agree with the remote origin.

### 9. Revoke access without losing work

Revoke Alex’s access while the agent’s device is offline. The remote must deny both immediately.
When the device reconnects, isolate unsynced edits from Alex and the agent.
Purge the local copy only after an authorized teammate can recover the work.
