# Nougat

An open source CLI for company source management, with access controls, gated volts, environments, live tasks, and change requests for any kind of content. It runs entirely locally or uses storage adapters for shared hosting.

Codename: Nougat / nugit. The icon is a nougat; nugit carries the meaning of “new git”.

Read [the design draft](DESIGN.md). Requirements and proposed mechanics are identified separately so the design can evolve through discussion.

The implementation language is undecided: Rust and TypeScript are candidates. Local files, Google Drive, GitHub, and an optional hosted service are intended storage choices. Durable history and change indexes belong to Nougat independently of the storage provider.

The GitHub adapter uses GitHub as a place to store Nougat content and records. Nougat owns its history, tasks, and change requests.

## Status

Design only. No implementation, dependencies, or executable checks yet.

## Verification

Review the design against the agreed requirements and check whitespace with `git diff --check` from the containing repository.
