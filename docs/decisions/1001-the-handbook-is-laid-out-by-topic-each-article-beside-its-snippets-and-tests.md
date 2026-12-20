# 1001. The handbook is laid out by topic, each article beside its snippets and tests

- **Status:** Accepted
- **Date:** 2026-12-16
- **Deciders:** Marcin Polewski

## Context

A reader looks for a technique by what it does to the machine: its graphics, its sprites, its raster timing, its sound,
its I/O ([#3](https://github.com/NCodeGroup/c64-handbook/issues/3)).

An article, its snippet and its test change together: a change to the snippet changes the article's claims and the
expectation its test compares ([#4](https://github.com/NCodeGroup/c64-handbook/issues/4)).

GitHub shows a folder's `README.md` below the folder's list of files.

The verify tool, planned in [#4](https://github.com/NCodeGroup/c64-handbook/issues/4), finds each snippet where this
record puts it; the skills, planned in [#11](https://github.com/NCodeGroup/c64-handbook/issues/11), are one for each
area of this layout.

## Decision

The handbook has eleven folders at the repository's root, one per topic:

| Folder | What it holds |
| --- | --- |
| `hardware/` | The hardware reference: the 6510, the memory map, the VIC-II, the SID, the CIAs and the PLA, as a programmer meets them |
| `graphics/` | Character and bitmap modes, colour, scrolling and character sets |
| `sprites/` | Sprites, their priorities and collisions, and multiplexing more than eight |
| `raster/` | Raster interrupts and timing to the cycle |
| `sound/` | The SID: music, sound effects and samples |
| `io/` | The keyboard, joysticks and paddles, the disk drive, tape, the serial bus and the user port |
| `optimization/` | Speed and size: counting cycles, unrolled loops, tables and self-modifying code |
| `gotchas/` | The pitfalls that catch a programmer new to the machine |
| `teardowns/` | Explanations of productions, such as demos, and of how their techniques work |
| `skills/` | The Claude Code skills that package the handbook, planned in [#11](https://github.com/NCodeGroup/c64-handbook/issues/11) |
| `sources/` | The catalogue of the sources the handbook draws on, planned in [#5](https://github.com/NCodeGroup/c64-handbook/issues/5) |

- An article is a folder, `<topic>/<slug>/`, its slug in lowercase kebab case, such as
  `raster/stable-raster-interrupt/`. It holds the article as `README.md`, which GitHub shows when a reader opens the
  folder; each snippet as `<name>.asm`, 64tass source; and each snippet's test beside it, as the files whose names
  start with `<name>.test.`, such as `<name>.test.json`, whose content the verify tool of
  [#4](https://github.com/NCodeGroup/c64-handbook/issues/4) sets.
- A teardown is an article in `teardowns/`, named for the production, such as `teardowns/nine/`.
- Each topic folder has a `README.md` that lists its articles, one line each. The first story that adds an article to a
  topic creates its folder and that `README.md`; no empty topic folder is committed.
- `skills/` and `sources/` hold no articles: the stories that start them,
  [#11](https://github.com/NCodeGroup/c64-handbook/issues/11) and
  [#5](https://github.com/NCodeGroup/c64-handbook/issues/5), set the shape of their files.
- The handbook's own tools are in `tools/`, the first of them the verify tool of
  [#4](https://github.com/NCodeGroup/c64-handbook/issues/4).

## Options considered

- By kind of program: games, demos, applications, music. Rejected: one technique serves several kinds, and would be
  repeated or scattered.
- Articles, snippets and tests each in a folder of their own, such as `articles/`, `snippets/` and `tests/`. Rejected: a
  change to one technique spans three folders, and a reader looks for its code somewhere else.
- One Markdown file per article, `<topic>/<slug>.md`, beside `<slug>.asm`. Rejected: an article with several snippets,
  such as a teardown, fills its topic's folder with files.
- By topic, each article a folder of its own beside its snippets and tests (chosen).

## Consequences

- The verify tool finds each snippet as `<topic>/<slug>/<name>.asm`, with its test beside it.
- A topic the table lacks is added by a record that amends this one.
- Moving an article to another topic changes every link to it.

## References

- [#3](https://github.com/NCodeGroup/c64-handbook/issues/3), the story that records the handbook's design
- [#4](https://github.com/NCodeGroup/c64-handbook/issues/4), the verify tool
- [#5](https://github.com/NCodeGroup/c64-handbook/issues/5), the catalogue of sources
- [#11](https://github.com/NCodeGroup/c64-handbook/issues/11), the handbook packaged as skills
- [ADR-1000](1000-the-handbook-is-written-for-programmers-who-know-6502-assembly.md): The handbook is written for programmers who know 6502 assembly
