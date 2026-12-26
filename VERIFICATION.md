# Verification receipts

## Bounded model

Run `npm run model` with Java, Bash, curl and shasum installed. model/check.sh fetches the [official v1.7.4 jar](https://github.com/tlaplus/tlaplus/releases/download/v1.7.4/tla2tools.jar) and verifies SHA-256 936a262061c914694dfd669a543be24573c45d5aa0ff20a8b96b23d01e050e88. Set TLA_JAR to an absolute path for a cached copy. From the model scratch directory the positive run is

```bash
java -XX:+UseParallelGC -Xmx512m -cp "$TLA_JAR" tlc2.TLC -workers 1 -config Headls.cfg Headls.tla
```

Two author tasks can each save up to twice. Two distinct reviewers can approve in either order. One global policy revocation disables further approvals and commits. Stage models an in-flight publish that can race another operation. Test represents success. Failed operations stutter. Atomic checks that accepted revisions and committed tasks advance together. Gated checks request evidence and authorized vote sets. Current requires successful current checks, request, both approvals, valid authority and the exact staged basis at commit. CAS checks the staged target revision on every accepted transition.

TLC 2.19 completed exhaustive breadth-first checking with no reported error. The unsafe mutant removes commit revalidation. Its first trace violates Current after revocation. Checking CAS alone on the same mutant finds two commits staged against the same target. The two errors below are expected negative controls. The model omits storage, paths, credentials, transport, crash recovery and liveness. It allows unrelated task activity without invalidating the staged target. The implementation uses a stricter whole-repository digest for write serialization. No implementation proof is claimed.

```text
TLC2 Version 2.19 of 08 August 2024 (rev: 5a47802)
Model checking completed. No error has been found.
13994 states generated, 3002 distinct states found, 0 states left on queue.
The depth of the complete state graph search is 24.
Error: Action property Current is violated.
State 1: <Initial predicate>
State 2: <Save line 18, col 2 to line 21, col 45 of module Headls>
State 3: <Test line 23, col 2 to line 25, col 49 of module Headls>
State 4: <Submit line 27, col 2 to line 29, col 49 of module Headls>
State 5: <Approve line 31, col 2 to line 34, col 49 of module Headls>
State 6: <Approve line 31, col 2 to line 34, col 49 of module Headls>
State 7: <Stage line 39, col 2 to line 41, col 51 of module Headls>
State 8: <Revoke line 48, col 2 to line 49, col 50 of module Headls>
State 9: <Commit line 43, col 2 to line 46, col 45 of module Headls>
Error: Action property CAS is violated.
State 1: <Initial predicate>
State 2: <Save line 18, col 2 to line 21, col 45 of module Headls>
State 3: <Test line 23, col 2 to line 25, col 49 of module Headls>
State 4: <Submit line 27, col 2 to line 29, col 49 of module Headls>
State 5: <Approve line 31, col 2 to line 34, col 49 of module Headls>
State 6: <Approve line 31, col 2 to line 34, col 49 of module Headls>
State 7: <Stage line 39, col 2 to line 41, col 51 of module Headls>
State 8: <Save line 18, col 2 to line 21, col 45 of module Headls>
State 9: <Test line 23, col 2 to line 25, col 49 of module Headls>
State 10: <Submit line 27, col 2 to line 29, col 49 of module Headls>
State 11: <Approve line 31, col 2 to line 34, col 49 of module Headls>
State 12: <Approve line 31, col 2 to line 34, col 49 of module Headls>
State 13: <Stage line 39, col 2 to line 41, col 51 of module Headls>
State 14: <Commit line 43, col 2 to line 46, col 45 of module Headls>
State 15: <Commit line 43, col 2 to line 46, col 45 of module Headls>
```

## Implementation

Node 24.22.3, OpenJDK 21, Bun 1.3.4. Built with npm run build, packed with npm pack, installed the resulting tarball into an isolated prefix and ran npm test with HEADLS_BIN set to the installed headls path. The README walkthrough also passed in embedded mode. Each command starts a separate process. The HTTP test uses a loopback server backed by SQLite. The parent repository ran bun run check (39 tests, zero failures, Svelte zero errors or warnings) and bun run build successfully after frozen installation. No model calls were required.

```text
local starting
local created demo-REDACTED
local stale draft preserved
local checks, role separation, duplicate and insufficient reviews refused
local one CAS winner, stale loser, conflict, fresh client read main=1
local volt denied, revocation invalidated evidence, no partial publish
missing structure/create/test providers refused
local cleanup verified
http://127.0.0.1:40957
http starting
http created demo-REDACTED
http stale draft preserved
http checks, role separation, duplicate and insufficient reviews refused
http one CAS winner, stale loser, conflict, fresh client read main=1
http volt denied, revocation invalidated evidence, no partial publish
http forged identity and unauthorized cleanup refused
http cleanup verified
```

## Hosted boundary

Sites reported a successful owner-private deployment at https://headls-lab.feuersteiner.chatgpt.site and confirmed DB has the roots table. The embedded browser test script passed against the local handler. The Cloud network policy refused the hosted HTTPS tunnel before authentication. That refusal does not establish access control or live behavior. Hosted CLI access, gateway rejection, D1 persistence and the live race remain unverified. Run `node test/accept.mjs live` from an authorized network with the service token configured as described in README.md.

## Version 0.2 finalization

Packed and installed headls-lab-0.2.0.tgz. Ran npm test with HEADLS_BIN pointing at the new installed CLI. The direct hook tests use an in-memory SQLite database. The acceptance suite uses separate CLI processes and disk-backed SQLite with and without an HTTP server. The revised finance walkthrough also published invoice 1042, read it back as a guest and removed the test repo. The earlier Markdown walkthrough passed with the 0.2 client against a locally started copy of the archived 0.1 server. Neither result verifies the hosted gateway. The live test now includes the Finance scenarios.

```text
Created smoke-REDACTED
Checked and submitted docs/hello.md
Approved by cam
Approved by dan
One publish accepted · stale publish rejected
Fresh guest read verified
Removed synthetic repository
governance passed: atomic plans, creation evidence, versions, timeout, failed checks and in-flight membership removal
local starting
local created demo-REDACTED
local stale draft preserved
local checks, role separation, duplicate and insufficient reviews refused
local one CAS winner, stale loser, conflict, fresh client read main=1
local exact invoice approvals passed, absent Leadership blocked entire mixed publish
local volt denied, revocation invalidated evidence, no partial publish
missing structure/create/test providers refused
local cleanup verified
http://127.0.0.1:33071
http starting
http created demo-REDACTED
http stale draft preserved
http checks, role separation, duplicate and insufficient reviews refused
http one CAS winner, stale loser, conflict, fresh client read main=1
http exact invoice approvals passed, absent Leadership blocked entire mixed publish
http volt denied, revocation invalidated evidence, no partial publish
http forged identity and unauthorized cleanup refused
http cleanup verified
```

TLC was rerun without changing the abstraction. The same successful counts and both expected mutant counterexamples were observed. Hook execution, team composition, invoice identity and mixed-directory enforcement are tested in JavaScript only. They are outside this model.

## Private deployment of 0.2.0

Sites reported success for deployment appgdep_6b30267c995c8191b03b4930168b7dd1, saved Site version 3, with source commit e5d158ea2b07f45d156fa092648da5c443016925. The deployed entry point is identical to core.mjs in this archive. Its SHA-256 is f58df836174b737fa971d5e60cf49977ee13c294386d8992a0704aeb4f18dee8. Sites confirmed the same single-owner access policy, URL and D1 DB binding with table roots. The initial migration is unchanged. The 0.1 archive and saved Site version 2 remain available.

The Cloud network grant has not been applied. No request to the blocked hostname was retried. Use the live test in README.md on an authorized network to check real gateway rejection, persistence, approvals and concurrency.
