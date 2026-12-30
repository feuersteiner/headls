# headls

An open source CLI for company source management, with access controls, gated volts, environments, live tasks, and change requests for any kind of content. It runs entirely locally or uses storage adapters for shared hosting.

The name pairs `head` with the command `ls` and reads as “headless”.

## Evaluate a design

Run `bun install --frozen-lockfile` and set `TYPESAFE_AI_API_KEY` in `.env`.

```sh
bun evaluate
bun evaluate v2/1-design.md
bun evaluate --text "Each change records the agent and the person who delegated it."
```

Run `bun evaluate` from the headls root to send Jev one diff per changed file.
Pass a filename to limit the run to that file. Each diff combines staged and unstaged
changes against `HEAD`. New files are included unless ignored. Files without text changes
appear as skipped. Use `--text` for a string or piped input.

Each file lists failures and how to pass, followed by passing checks. Questions below
50% relevance count separately. For the rest, alignment of 50% or higher passes.
Add `--json` for the full results, including both values for every [question](./principles.json).

## Verification

The design requires no setup. Review it against the agreed requirements.
Run `git diff --check` from the repository root to check whitespace.
