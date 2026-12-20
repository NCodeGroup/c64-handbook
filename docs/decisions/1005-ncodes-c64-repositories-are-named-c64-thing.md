# 1005. NCode's C64 repositories are named `c64-<thing>`

- **Status:** Accepted
- **Date:** 2026-12-16
- **Deciders:** Marcin Polewski

## Context

NCodeGroup's public Commodore 64 repositories are:

- `NCodeGroup/c64`, NCode C64, the emulator, under GPL-3.0-or-later;
- `NCodeGroup/c64-roms`, royalty-free ROMs under MIT;
- `NCodeGroup/c64-handbook`, this handbook, under MIT;
- `NCodeGroup/c64-tank-wars`, a Tank Wars style artillery duel for the C64 in BASIC V2 and 6502 assembly, under MIT.

The handbook holds snippets and references, never whole programs.

A repository has its own issues, CI, releases and licence; a folder shares those of the repository it is in.

## Decision

NCode's Commodore 64 repositories are named `c64-<thing>`: `c64-` and a lowercase kebab-case name for what the
repository holds, such as `c64-roms`, `c64-handbook` and `c64-tank-wars`. `NCodeGroup/c64`, the emulator, is the
family's root and keeps its name.

Content gets a repository of its own, instead of a folder here, when any of these holds:

- it is a whole program, such as a game, a demo, an application or a tool for end users;
- it ships releases of its own;
- it is code two or more repositories build with, such as a shared build tool;
- it needs a licence other than that of
  [ADR-1003](1003-code-is-mit-and-text-is-cc-by-4-0.md).

Otherwise it is a folder here: an article, a snippet, a test, a teardown, a skill, an entry in the catalogue of sources,
or a tool only the handbook uses, such as the verify tool of [#4](https://github.com/NCodeGroup/c64-handbook/issues/4)
in `tools/`.

An article links a program in another repository and copies none of its code.

## Options considered

- One repository for all of NCode's C64 work. Rejected: the emulator is GPL-3.0-or-later and the handbook MIT and
  CC BY 4.0, and their CI and releases differ.
- Names chosen freely. Rejected: a family that shares a prefix is found together in the organization's list of
  repositories and in a search.
- `c64-<thing>`, and a repository only for a whole program, releases, shared code or another licence (chosen).

## Consequences

- A demo written whole goes in a repository of its own, and the article that explains its technique links it.
- A tool the handbook writes moves to a repository of its own once a second repository builds with it.

## References

- [#3](https://github.com/NCodeGroup/c64-handbook/issues/3), the story that records the handbook's design
- [#4](https://github.com/NCodeGroup/c64-handbook/issues/4), the story that adds the verify tool
- [ADR-1003](1003-code-is-mit-and-text-is-cc-by-4-0.md): Code is MIT and text is CC BY 4.0
- [NCodeGroup/c64](https://github.com/NCodeGroup/c64)
- [NCodeGroup/c64-roms](https://github.com/NCodeGroup/c64-roms)
- [NCodeGroup/c64-tank-wars](https://github.com/NCodeGroup/c64-tank-wars)
