# headls design decisions

1. **Agent permissions**. Agents inherit the permissions of the people they represent.
2. **Directory scope**. When writing to a directory, an agent can only use information within the scope set by the directory’s `admin`.
3. **Escalation**. If the work requires broader access, the agent must request clearance and return the result only to the person who delegated the work. That person decides what to share.
4. **History**. Record parallel work on separate branches. Preserve where they diverge and merge.
5. **Primitives**. Give people the greatest possible freedom with the fewest possible primitives. Only ask people to make choices that matter to the work.
6. **Repository metadata**. Reserve `.headls/` at the repository root for internal use.
7. **Directory configuration**. Any directory, including the repository root, can use `.handbook.headls` for YAML configuration.
8. **Root configuration**. Four files define how the organization works.
   - `.people.headls` lists people and teams.
   - `.access.headls` defines grants, scopes, visibility and restrictions.
   - `.handbook.headls` sets operating rules, change thresholds and review requirements.
   - `.hooks.headls` defines recipes, structural checks, tests and when they run.
9. **People and teams**. In `.people.headls`, `people` and `teams` are YAML mappings keyed by unique IDs.
   Each person has a `name`. Both `position` and `avatar` are optional.
   `avatar` points to an image in the repository. Without one, show the person’s initials.
   Each team has a `name` and a `members` list of person IDs.
   Teams can include a `description` and an `icon` (an emoji or a Material Symbols name).
10. **Permission levels**. `admin` includes `write`, and `write` includes `read`. List only the highest level needed.
11. **Permission lists**. Use person IDs directly and prefix team IDs with `team/`, as in `[sam, team/engineering]`.

## Open questions

- How do administrators define a directory’s scope?
- Who can grant an agent broader access?
- Should local and cloud agents follow the same access rules?
- Who is the author when a person records an agent’s work?
- How do administrators define rules?
- Which inherited rules can a directory override?
- Which rules govern a change to the rules themselves?
- Whose permissions does a hook use?
- What happens to unfinished work when a hook fails?
- Which version of the files should a check evaluate?
- When does a passing check expire?
- Which changes count toward the same task threshold?
- What information can AI use to assess a change’s impact?
- What counts as a dependency of the work under review?
- What should history preserve when a task changes dependencies?
- How should headls reconcile conflicting offline changes?
- What work can continue offline?
- When does revocation take effect on an offline device?
- Who can recover unsynced work after access is revoked?
- Which primitives does a database filesystem need from headls?
