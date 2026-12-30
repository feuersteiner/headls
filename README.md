# headls

An open source CLI for company source management, with access controls, gated volts, environments, live tasks, and change requests for any kind of content. It runs entirely locally or uses storage adapters for shared hosting.

The name pairs `head` with the command `ls` and reads as “headless”.

## Evaluate a design

Run `bun install --frozen-lockfile` and set `TYPESAFE_AI_API_KEY` in `.env`.

```sh
bun evaluate "Each change records the agent and the person who delegated it."
bun evaluate-uncomitted file v2/1-design.md
bun evaluate-uncomitted all
```

Run from the headls root. `evaluate-uncomitted` sends Jev one diff per file and prints JSON
keyed by path. It combines staged and unstaged changes against `HEAD` and includes new
untracked files. Ignored files stay local. Files without text changes appear as skipped.

Jev returns `relevance` and `evaluate` from 0 to 1 for every [question](./principles.json).
The JSON lists failures first. Each failure gives its meaning and what would pass in `toPass`.
Each pass gives its meaning. Questions with `relevance` below 0.5 appear in `lowRelevance`
with both values. For the rest, `evaluate` below 0.5 fails and 0.5 or higher passes.

## Verification

The design requires no setup. Review it against the agreed requirements.
Run `git diff --check` from the repository root to check whitespace.
