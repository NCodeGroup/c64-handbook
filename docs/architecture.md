# Architecture

[//]: # "Maintainers: describe the components, as a diagram and a table (Component, Role), and the rules the design
keeps."

How C64 Handbook is built. [assurance-case.md](assurance-case.md) explains why the design meets its security
requirements.

## Components

Not described yet.

## Design Rules

- Decisions the design rests on are recorded in [decisions/](decisions/README.md).

## Build and Release

CI
(`.github/workflows/ci.yml`) runs on every pull request, and runs the
project's test command, `node --test tools/`, and its build command once it has one. Releases are tagged when
`AGENTS.md`'s Landing section sets `release: tag`, and published too with `tag+release`, as
[ADR-0016](decisions/project-template/0016-releases-are-tagged-and-published-when-their-pull-request-merges.md)
records.

CI's `build-and-test` job also runs `node tools/check-skills.mjs`: it fails when a skill in `skills/` links a file
that doesn't exist, when a topic that holds an article has no skill, and when a skill doesn't link each of its
topic's articles and snippets, as
[ADR-1009](decisions/1009-the-handbook-is-a-claude-code-plugin-whose-skills-link-its-articles-and-never-copy-them.md)
records ([#11](https://github.com/NCodeGroup/c64-handbook/issues/11)).

`.github/workflows/c64-references.yml` runs `node tools/check-c64-links.mjs` on every pull request and each Monday:
it fails when a link into NCode C64's references, which has the shape
`https://github.com/NCodeGroup/c64/blob/HEAD/docs/references/<page>`, names a page that `NCodeGroup/c64`'s default
branch doesn't hold, as [ADR-1006](decisions/1006-the-handbook-links-ncode-c64s-references-and-never-copies-them.md)
asks ([#14](https://github.com/NCodeGroup/c64-handbook/issues/14)).

`.github/workflows/verify-snippets.yml` runs `node tools/verify-snippets.mjs` on every pull request: it assembles each
snippet with 64tass, runs it headless on NCode C64 at the commit the submodule `tools/ncode-c64` pins, which Dependabot
moves, on the 6569 and each other VIC-II revision its article's `chips` names, and fails when the last whole frame or
the cycle count differs from the snippet's test, as
[ADR-1008](decisions/1008-snippets-are-verified-on-ncode-c64-against-a-frame-or-a-cycle-count.md) records
([#4](https://github.com/NCodeGroup/c64-handbook/issues/4)).

The same run fails a snippet whose first two lines aren't `; Copyright © NCode Group` and
`; SPDX-License-Identifier: MIT`, the header [ADR-1003](decisions/1003-code-is-mit-and-text-is-cc-by-4-0.md) gives
each snippet, which `.template/Test-FileHeaders.ps1` doesn't read, naming the line that differs
([#13](https://github.com/NCodeGroup/c64-handbook/issues/13)).
