# Design: C64 Handbook

- **Status:** In progress (phase 1 of 1)
- **Date:** 2026-12-16
- **Issue:** [#3](https://github.com/NCodeGroup/c64-handbook/issues/3)
- **Authors:** Marcin Polewski

## Summary

C64 Handbook is guides, techniques, gotchas, tools and teardowns of demos for programming the Commodore 64, for games,
demos, applications, music and sound, graphics, sprites, I/O and speed. It holds snippets and references, never whole
programs. Every snippet is written for the handbook and verified in CI by assembling it with 64tass and running it
headless on NCode C64, with `tools/verify-snippets.mjs`
([ADR-1008](../decisions/1008-snippets-are-verified-on-ncode-c64-against-a-frame-or-a-cycle-count.md)).

Its central decisions are D1 to D8, each linked to its heading under Decisions: [D1](#d1-audience),
[D2](#d2-layout), [D3](#d3-front-matter), [D4](#d4-licences), [D5](#d5-provenance), [D6](#d6-repositories),
[D7](#d7-ncode-c64s-references) and [D8](#d8-how-stories-are-planned).

## Goals and Non-Goals

- G1. A programmer who knows 6502 assembly finds how to do something on the C64 by its topic.
- G2. Every snippet assembles with 64tass and runs on NCode C64 in CI, matching the expectation its article commits.
- G3. Every article states the chips and revisions, the video standards and the cycle counts its claims hold for, and
  what verified them.
- G4. Every text and snippet is the handbook's own, reusable under MIT for code and CC BY 4.0 for text.
- G5. A coding agent in another repository loads the handbook as Claude Code skills.

Non-goals: whole programs; a website for the handbook; copies of any source's text or code, or of NCode C64's
reference pages; teaching programming, BASIC V2 or 6502 assembly from the start; any change to NCode C64 or its
behaviour.

## Context

The repository is made from NCode's project template. Its first article is
[A stable raster interrupt](../../raster/stable-raster-interrupt/README.md).

NCode C64, [NCodeGroup/c64](https://github.com/NCodeGroup/c64), is an emulator exact to the cycle, licensed under
GPL-3.0-or-later, with a headless runner, `tools/trace.mjs`, which runs a start state and writes the last whole frame.

64tass is the 6502 assembler the snippets are written for; see [its reference manual](https://tass64.sourceforge.net/).

Many of the best explanations of C64 techniques state no licence, and Commodore's ROMs aren't freely licensed: D5 and
its record say what the handbook does about that.

## Design

- Topics and articles: eleven topic folders at the root; an article is `<topic>/<slug>/README.md`, beside its
  snippets, `<name>.asm`, and their tests, `<name>.test.<ext>` (D2).
- Front matter: each article opens with `chips`, `video`, `cycles` and `verified` (D3).
- Verification: a Node.js tool in `tools/` assembles each snippet with 64tass, runs it on NCode C64's headless runner
  fetched at a pinned commit, never copying its code, and compares the frame or cycle count with the test's
  expectation, in CI on every pull request, as
  [ADR-1008](../decisions/1008-snippets-are-verified-on-ncode-c64-against-a-frame-or-a-cycle-count.md) records.
- Sources: `sources/` catalogues each source with its address, its licence or that it states none, what the handbook
  may take from it and the date it was read; planned in [#5](https://github.com/NCodeGroup/c64-handbook/issues/5).
- Skills: `skills/` packages the handbook as Claude Code skills, one for each topic that holds an article and one
  for the catalogue of sources, each linking its articles and snippets, and the repository is a plugin marketplace
  other repositories add, as
  [ADR-1009](../decisions/1009-the-handbook-is-a-claude-code-plugin-whose-skills-link-its-articles-and-never-copy-them.md)
  records.
- Plans: each story is planned with `/plan-issue` (D8), and example plans are kept in `docs/plans/`; the first of
  them, [stable-raster-interrupt.md](../plans/stable-raster-interrupt.md), is the plan of
  [#6](https://github.com/NCodeGroup/c64-handbook/issues/6), the stable raster interrupt.
- Flow, one line: a story names its article and sources; its plan writes the snippets with their tests, then the
  article; its pull request passes the verify run and the Markdown checks; the merge lands it.

## Security Analysis

| Threat | Mitigation | What remains |
| --- | --- | --- |
| A source's text or code copied into an article | D5: everything is written for the handbook, and a review checks each article's Sources section | A copy a review misses: no tool compares an article with its sources |
| A snippet claimed to be stable to the cycle that isn't | The verify tool runs it on NCode C64 in CI, on each revision its front matter names ([#4](https://github.com/NCodeGroup/c64-handbook/issues/4)) | NCode C64's model can differ from hardware; a hardware check is listed under verified |
| A pinned NCode C64 commit or 64tass version with a defect | Both are pinned and kept current, as [ADR-0008](../decisions/project-template/0008-external-inputs-are-pinned-and-kept-current.md) says ([#4](https://github.com/NCodeGroup/c64-handbook/issues/4)) | A run trusts what is pinned until the pin moves |

## Failure Modes

| Failure | Impact | Detection | Response |
| --- | --- | --- | --- |
| NCode C64's runner refuses a revision an article names | The article's snippet can't be verified on it | CI fails, naming the snippet and the revision ([#4](https://github.com/NCodeGroup/c64-handbook/issues/4)) | The article narrows chips, or waits until NCode C64 accepts the revision |
| A page of NCode C64's references moves | A link in an article breaks | `node tools/check-c64-links.mjs` fails in CI on the next pull request or the weekly run, naming the file, the line and the link ([#14](https://github.com/NCodeGroup/c64-handbook/issues/14)) | The link is fixed in the article |
| A pinned commit moves and a snippet's result changes | The expectation no longer matches | CI fails on the pull request that moves the pin | The snippet or its expectation is fixed in that pull request |
| An article or snippet moves, or a new one lands | A skill links a file that is gone, or misses one | `node tools/check-skills.mjs` fails in CI's `build-and-test` job, naming the skill and the link or the file ([#11](https://github.com/NCodeGroup/c64-handbook/issues/11)) | The topic's skill is fixed in the same pull request |

## Decisions

### D1. Audience

The handbook is written for programmers who write, or want to write, software for the Commodore 64: games, demos,
applications, and music and sound. It expects its reader to know how to program in some language and to know the
6502's registers, instructions and addressing modes.

Recorded in [ADR-1000](../decisions/1000-the-handbook-is-written-for-programmers-who-know-6502-assembly.md).

### D2. Layout

The handbook has eleven folders at the repository's root, one per topic. An article is a folder, `<topic>/<slug>/`,
that holds the article as `README.md`, each snippet as `<name>.asm` and each snippet's test beside it.

Recorded in
[ADR-1001](../decisions/1001-the-handbook-is-laid-out-by-topic-each-article-beside-its-snippets-and-tests.md).

### D3. Front matter

An article's `README.md` opens with YAML front matter holding four keys in this order and no other: `chips`, `video`,
`cycles` and `verified`.

Recorded in
[ADR-1002](../decisions/1002-each-articles-front-matter-states-its-chips-video-standard-cycles-and-verification.md).

### D4. Licences

Code is MIT, as `LICENSE.txt` grants: every snippet, test, tool and script, and every fenced code block in any Markdown
file. Text is CC BY 4.0: every Markdown file in the eleven topic folders, apart from its fenced code blocks.

Recorded in [ADR-1003](../decisions/1003-code-is-mit-and-text-is-cc-by-4-0.md).

### D5. Provenance

Every text and every line of code in the handbook is written for it. A source is explained in the handbook's own words,
linked and credited, whatever its licence.

Recorded in [ADR-1004](../decisions/1004-the-handbooks-text-and-code-are-written-for-it.md).

### D6. Repositories

NCode's Commodore 64 repositories are named `c64-<thing>`. Content gets a repository of its own when it is a whole
program, ships releases of its own, is code two or more repositories build with, or needs another licence; otherwise
it is a folder here.

Recorded in [ADR-1005](../decisions/1005-ncodes-c64-repositories-are-named-c64-thing.md).

### D7. NCode C64's references

`docs/references/` of `NCodeGroup/c64` stays the emulator's. The handbook links a page and copies none of its text,
tables or code.

Recorded in [ADR-1006](../decisions/1006-the-handbook-links-ncode-c64s-references-and-never-copies-them.md).

### D8. How stories are planned

One story holds one article with its snippets and their tests, in one topic folder, or one teardown, one change to the
catalogue of sources, one tool or the skills. The handbook keeps example plans in `docs/plans/`.

Recorded in [ADR-1007](../decisions/1007-each-story-adds-one-article-with-its-snippets-and-tests.md).

## Open Questions

- Q1. How a snippet's test states its expectation, and where an expected frame is kept: answered by
  [ADR-1008](../decisions/1008-snippets-are-verified-on-ncode-c64-against-a-frame-or-a-cycle-count.md).
- Q2. When NCode C64's headless runner accepts a VIC-II revision besides the 6569, such as the 8565: that is
  `NCodeGroup/c64`'s work, which #4's tool takes by moving its pinned commit.

## Rollout and Phases

One phase: the design and its records, the verify tool, the catalogue of sources, the first articles and teardowns, and
the skills, each a story in this repository. The epic that holds them is in NCode's private planning repository, so
this public design links no epic, as
[ADR-0057](../decisions/project-template/0057-planning-is-private-and-execution-is-public.md) says.

## References

- The eight records:
  [ADR-1000](../decisions/1000-the-handbook-is-written-for-programmers-who-know-6502-assembly.md),
  [ADR-1001](../decisions/1001-the-handbook-is-laid-out-by-topic-each-article-beside-its-snippets-and-tests.md),
  [ADR-1002](../decisions/1002-each-articles-front-matter-states-its-chips-video-standard-cycles-and-verification.md),
  [ADR-1003](../decisions/1003-code-is-mit-and-text-is-cc-by-4-0.md),
  [ADR-1004](../decisions/1004-the-handbooks-text-and-code-are-written-for-it.md),
  [ADR-1005](../decisions/1005-ncodes-c64-repositories-are-named-c64-thing.md),
  [ADR-1006](../decisions/1006-the-handbook-links-ncode-c64s-references-and-never-copies-them.md) and
  [ADR-1007](../decisions/1007-each-story-adds-one-article-with-its-snippets-and-tests.md).
- [ADR-0042](../decisions/project-template/0042-work-is-planned-as-epics-stories-and-plan-steps-on-a-kanban-flow.md): Work is planned as epics, stories and plan steps, on a Kanban flow.
- [ADR-0057](../decisions/project-template/0057-planning-is-private-and-execution-is-public.md): Planning is private and execution is public.
- [NCodeGroup/c64](https://github.com/NCodeGroup/c64) and [NCodeGroup/c64-roms](https://github.com/NCodeGroup/c64-roms).
- [The 64tass reference manual](https://tass64.sourceforge.net/).
- [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
