# headls design decisions and open questions

## Open questions

None for the first release.

### Deferred to the cloud service

- Who can grant an agent broader access?
- Should local and cloud agents follow the same access rules?

## v1 decisions

1. **Direct changes**. A `change` is the equivalent of a commit. Read/write access allows small edits below the threshold without the overhead of a task.
2. **Task threshold**. AI applies a sysadmin-defined rule to decide when impact warrants a task, considering cross-file references. Even a small edit can affect other files.
3. **Uncertainty**. If AI cannot judge the impact confidently, require a task so a reviewer can assess it.
4. **Cumulative impact**. Evaluate related changes together so splitting an edit cannot bypass the threshold.
5. **Reviewers**. Cascading organization and directory rules set minimum requirements. Task creators can add reviewers without weakening those requirements.
6. **Self-approval**. Cascading rules must explicitly allow self-approval, including approval of work by a personal agent. Independent review is the default.
7. **Approval expiry**. Changes affecting reviewed work, dependencies or applicable rules invalidate approvals. Unrelated edits leave approvals intact.
8. **Merge targets**. Subtasks merge into the parent to keep unfinished work isolated. Stacked tasks merge individually into main so each can ship separately.
9. **Stack order**. Review in parallel to save time. Merge in dependency order so prerequisites land first.
10. **Closed dependencies**. Closing B without merging in A → B → C automatically rebases C onto A so work can continue without B.
11. **Conflict resolution**. headls flags unresolved conflicts to task owners, who decide how much authority to give agents.
12. **Hidden directories**. Grants can explicitly cover hidden descendants so authorized people need no further permission.
13. **Grant syntax**. Separate `path` (glob), `access`, `scope` and `include-hidden` for clarity. Every scope includes the matched path. Choose `self`, `direct-children` or `all-descendants`. `include-hidden` defaults to `false`.
14. **Revocation**. Revoke human and agent access immediately. Preserve unfinished work so authorized members can continue.
15. **Agent permissions**. Agents inherit human permissions by default. Per-agent or per-task restrictions limit access to what the work needs.
16. **TEST hooks**. All applicable tests accumulate so local rules cannot bypass inherited checks.
17. **Passing tests**. All applicable tests must pass before recording a `change` or requesting review. Until then, edits remain uncommitted so failing work stays out of history.
18. **Test timing**. Configure when each test runs so expensive checks can run on demand. All applicable tests must pass on commit.
19. **Creator hooks**. Files covered by a directory’s creator hook must be created through the designated recipe so manual creation cannot bypass the workflow.
20. **Moving files**. Reject moves of existing files into directories governed by a mandatory creator hook so moves cannot bypass the required recipe.
21. **Organizer hook**. Reject structural violations and suggest fixes. Leave edits to the author because structural changes can affect permissions and cross-file references.
22. **Hook order**. Run the creator when creating files, validate structure with the organizer, verify all applicable tests, then record the change. Stop at the first failing stage to avoid unnecessary work.

### Administration

The organization is the repository’s root directory, so the same grant model applies at every level.
An `admin` manages permissions and rules within the grant’s scope.
The organization’s creator gets `owner` access, which makes them the root directory’s `admin`.

## v2 decisions

1. **Agent permissions**. By default, a person and their agent share one identity and the same permissions.
2. **Directory scope**. An admin sets the scope by deciding who can read the directory.
   For work in that directory, headls only supplies sources the author and every reader can access.
   headls keeps sessions with different scopes separate.
3. **Escalation**. Defer agent clearance requests to the cloud service.
   After clearance, the agent returns the result only to the person who delegated the work.
   That person decides what to share.
4. **History**. Record parallel work on separate branches. Preserve where they diverge and merge.
5. **Primitives**. Give people the greatest possible freedom with the fewest possible primitives. Only ask people to make choices that matter to the work.
6. **Repository metadata**. Reserve `.headls/` at the repository root for internal use.
7. **Directory rules**. How do administrators define rules? An admin can write rules in YAML in any directory’s `.config.headls`, including the root.
8. **Organization files**. Three files define how the organization works.
   - `.people.headls` lists people and teams.
   - `.config.headls` says who can edit files, which tests must pass and who must approve the work.
     headls checks permissions on every action and requires those approvals before merging.
   - `.hooks.headls` defines how to create files and where they belong.
9. **People and teams**. In `.people.headls`, `people` and `teams` are YAML mappings keyed by unique IDs.
   Each person has a `name`. Both `position` and `avatar` are optional.
   `avatar` points to an image in the repository. Without one, show the person’s initials.
   Each team has a `name` and a `members` list of person IDs.
   Teams can include a `description` and an `icon` (an emoji or a Material Symbols name).
10. **Permission levels**. `admin` includes `write`, and `write` includes `read`. List only the highest level needed.
11. **Permission lists**. Use person IDs directly and prefix team IDs with `team/`, as in `[sam, team/engineering]`.
12. **Acceptance tests**. Put recurring tests in `.config.headls`, such as a brand voice check for every article.
    Add tests specific to one campaign to its task.
    All applicable tests, including inherited ones, must pass before headls records a change or accepts a review request.
13. **Project tools**. headls manages packages through Bun. Teams list tools once in the root `.config.headls`.
    headls keeps Bun’s setup files inside `.headls/`.
    People run scripts by the names their team chose, such as `check-copy`.
14. **Package and script commands**. `headls install` installs all project tools.
    Use `headls install <package>` or `headls uninstall <package>` to add or remove one package.
    Use `headls run <script>` to run a named script.
15. **Exclusive directories**. By default, directories add local permissions to inherited ones.
    `exclusive: true` stops permission inheritance, including `admin`. Subdirectories inherit from there as usual.
    Tests and review requirements still cascade.
16. **Authorship**. The person who records a change remains its author even when an agent did the work.
    Use `--agent <name>` and `--model <name>` to record the agent and model alongside the author.
17. **First release**. Ship the local workflow through [task review and merge](#first-release-test).
    Publish the primitives on npm so the CLI and a future server can use the same rules.
18. **Identity**. Without a remote, use the GitHub username configured in `headls.user` for local attribution.
    With a remote, the server identifies each person by a bearer token stored in the operating system’s keychain.
    Check access against the current `.people.headls` and `.config.headls` on every action.
19. **Removing a test**. When a task removes a required test, headls automatically requires an admin
    of the directory that defined it to approve the task before merge.
    That approval replaces the requirement to pass that test for this task only.
20. **Test permissions**. Tests can read the entire repository in an isolated CI environment.
    Any edits stay in that environment.
21. **Merge checks**. Test results and approvals expire only if an edit affects the change or task under review.
    Unrelated edits leave both valid.
22. **Organization setup**. `headls init` starts an organization in the current directory.
    It creates `.headls/`, registers the creator in `.people.headls` and grants root admin access in `.config.headls`.
    Running it again preserves existing configuration and permissions.

### First release test

Alex and Sam run a store. Alex edits the prices and fixes a typo in the FAQ.
For this test, Alex saves changes to a task instead of using `--direct`.

- **Save a change**. Alex records only the new prices.
  After reopening headls, the FAQ edit is still pending.
- **Check permissions**. Alex can edit prices but cannot read payroll.
- **Keep draft prices off the store**. Customers still see the old prices.
- **Run checks**. Alex adds a price without a currency.
  The test blocks this change and keeps the draft intact.
- **Review and merge**. Sam requests a fix, then approves the corrected prices.
  An unrelated FAQ edit leaves the test results and Sam’s approval intact.
  If a new tax rate changes the final prices, headls reruns the tests and asks Sam to review again.

Run the same test by importing the primitives from npm. Both paths must enforce the same rules.

### After the first release

- Direct changes and AI assessment of related edits.
- Tasks that depend on each other and their history.
- Remote sync, offline conflicts and recovery after revocation.
- [System of Record](v2-design.md#deferred-to-the-system-of-record-package). Querying and updating individual records in files.
