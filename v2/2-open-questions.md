# headls design decisions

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
7. **Directory rules**. An admin can write rules in YAML in any directory’s `.config.headls`, including the root.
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
17. **First release**. Ship the local workflow through [milestone 5](../v1/4-milestones.md#5-review-and-merge-a-task).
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

## First release test

Alex and Sam run a store. Alex edits the prices and fixes a typo in the FAQ.
For this test, Alex saves changes to a task instead of using milestone 1’s `--direct` option.

- [Save a change](../v1/4-milestones.md#1-save-a-change-locally). Alex records only the new prices.
  After reopening headls, the FAQ edit is still pending.
- [Check permissions](../v1/4-milestones.md#2-limit-what-people-and-agents-can-do). Alex can edit prices but cannot read payroll.
- [Keep draft prices off the store](../v1/4-milestones.md#3-keep-unfinished-work-in-a-task). Customers still see the old prices.
- [Run checks](../v1/4-milestones.md#4-enforce-the-rules-before-saving-work). Alex adds a price without a currency.
  The test blocks this change and keeps the draft intact.
- [Review and merge](../v1/4-milestones.md#5-review-and-merge-a-task). Sam requests a fix, then approves the corrected prices.
  An unrelated FAQ edit leaves the test results and Sam’s approval intact.
  If a new tax rate changes the final prices, headls reruns the tests and asks Sam to review again.

Run the same test by importing the primitives from npm. Both paths must enforce the same rules.

## Open questions

None for the first release.

## After the first release

- [Milestone 6](../v1/4-milestones.md#6-enforce-the-threshold-for-direct-changes). Direct changes and AI assessment of related edits.
- [Milestone 7](../v1/4-milestones.md#7-keep-dependent-tasks-up-to-date). Tasks that depend on each other and their history.
- [Milestones 8 and 9](../v1/4-milestones.md#8-sync-with-a-remote-origin). Remote sync, offline conflicts and recovery after revocation.
- [System of Record](1-design.md#deferred-to-the-system-of-record-package). Querying and updating individual records in files.

## Deferred to the cloud service

- Who can grant an agent broader access?
- Should local and cloud agents follow the same access rules?
