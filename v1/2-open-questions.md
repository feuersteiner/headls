# headls design decisions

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

## Administration

The organization is the repository’s root directory, so the same grant model applies at every level.
An `admin` manages permissions and rules within the grant’s scope.
The organization’s creator gets `owner` access, which makes them the root directory’s `admin`.

## Open questions

- How do administrators define rules?
