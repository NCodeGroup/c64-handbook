# 1006. The handbook links NCode C64's references and never copies them

- **Status:** Accepted
- **Date:** 2026-12-16
- **Deciders:** Marcin Polewski

## Context

The `docs/references/` folder of `NCodeGroup/c64` holds one page for each source the emulator is built from, such as
`vic-ii-models.md`, `sid-6581-8580.md`, `cia-6526.md` and `c64-memory-map.md`. Each page lists its sources with the
date it read them and says what the emulator uses them for. They were read on 2026-12-16 in
[the folder](https://github.com/NCodeGroup/c64/tree/HEAD/docs/references).

NCode C64 is licensed under GPL-3.0-or-later, so a copy of its pages would carry that licence, not that of
[ADR-1003](1003-code-is-mit-and-text-is-cc-by-4-0.md).

Those pages serve the emulator's work: they record its sources, what is known of their licences and what the emulator
takes from them, not lessons for a programmer.

Two copies of a page drift apart.

## Decision

`docs/references/` of `NCodeGroup/c64` stays the emulator's.

The handbook links a page at `https://github.com/NCodeGroup/c64/blob/HEAD/docs/references/<page>.md`, an address that
follows that repository's default branch, where an article's reader wants its detail, and copies none of its text,
tables or code.

A fact an article takes from such a page is credited to the page's own source in the article's `## Sources` section and
written in the handbook's words, as [ADR-1004](1004-the-handbooks-text-and-code-are-written-for-it.md) says.

A gap the handbook finds in such a page is filed as an issue in `NCodeGroup/c64`, never fixed by a copy here.

## Options considered

- Copy the pages into the handbook. Rejected: a copy carries GPL-3.0-or-later, and the two copies drift.
- Move the pages into the handbook. Rejected: they record what the emulator is built from, and the emulator's own
  documents link them.
- Link them (chosen).

## Consequences

- A page that `NCodeGroup/c64` moves or renames breaks a link here, and `node .template/check-markdown.mjs`, which
  skips every link with a scheme, doesn't catch it.

## References

- [#3](https://github.com/NCodeGroup/c64-handbook/issues/3), the story that records the handbook's design
- [The folder](https://github.com/NCodeGroup/c64/tree/HEAD/docs/references)
- [NCodeGroup/c64](https://github.com/NCodeGroup/c64)
- [ADR-1003](1003-code-is-mit-and-text-is-cc-by-4-0.md): Code is MIT and text is CC BY 4.0
- [ADR-1004](1004-the-handbooks-text-and-code-are-written-for-it.md): The handbook's text and code are written for it
