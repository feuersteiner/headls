# headls

An open source CLI for company source management, with access controls, gated volts, environments, live tasks, and change requests for any kind of content. It runs entirely locally or uses storage adapters for shared hosting.

The name pairs `head` with the command `ls` and reads as “headless”.

## Evaluate a design

Run `bun install --frozen-lockfile` and set `TYPESAFE_AI_API_KEY` in `.env`.

```sh
bun evaluate "Each change records the agent and the person who delegated it."
```

Jev checks each question in [principles.json](./principles.json) for relevance.
`evaluate` ranges from 0 to 1 for relevant questions and is `null` for the rest.

## Verification

The design requires no setup. Review it against the agreed requirements.
Run `git diff --check` from the repository root to check whitespace.
