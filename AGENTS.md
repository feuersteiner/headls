# headls

Read [the design](.refs/v2-design.md) and [the v2 decisions](.refs/open-questions.md#v2-decisions).
The [Alex and Sam scenario](.refs/open-questions.md#first-release-test) defines v1 acceptance.
Ship the local workflow through task review and merge. Remote collaboration comes later.

## Domain ownership

- `src/iam/` resolves identities, grants and permissions.
- `src/tasks/` manages task ownership and status.
- `src/changes/` records selected edits and history.
- `src/reviews/` tracks approvals and decides whether a task can merge.
- `src/checks/` runs checks configured in `.config.headls`.
- `src/storage/` defines the read/write interface and provides the local adapter.
- `cli/` parses commands with Clinguini, calls the public npm primitives and formats results.

Enforce rules in the primitives so every caller gets the same behavior.

## Agent work

Work only on the assigned files and contract. Flag any required changes outside that scope.
Report the diff, checks run and unresolved issues at the agreed stopping point.

## Verification

- Test public return values, errors and observable state changes.
- Run the Alex and Sam scenario through both the CLI and the npm primitives.
- Specify preconditions and postconditions for critical functions and test those properties.
- Model critical workflows in TLA+ and check invariants with TLC on bounded inputs.
