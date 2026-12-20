# 1004. The handbook's text and code are written for it

- **Status:** Accepted
- **Date:** 2026-12-16
- **Deciders:** Marcin Polewski

## Context

Many of the best explanations of C64 techniques state no licence. Linus Åkesson (lft) explains Nine in an article and a
video, [Nine Explained](https://www.linusakesson.net/scene/nine/explanation.php), posted on 28 February 2025.
Rodents in the Attic, a small C64 demo released at X 2026, is explained in a video on
[its page](https://www.linusakesson.net/scene/rodents-in-the-attic/index.php), posted on 30 July 2026, with its `.prg`
to download and no source code. Neither page states a licence; the pages were read on 2026-12-16.

Copyright keeps a work's expression, not the ideas, procedures or methods it describes, as
[17 U.S.C. § 102(b)](https://www.law.cornell.edu/uscode/text/17/102) says.

Commodore's ROMs, the KERNAL, BASIC and the character set, are not freely licensed.
[NCodeGroup/c64-roms](https://github.com/NCodeGroup/c64-roms) holds royalty-free ROMs under the MIT License and holds no
Commodore ROM image, listing or disassembly.

The handbook's code is MIT and its text CC BY 4.0, as
[ADR-1003](1003-code-is-mit-and-text-is-cc-by-4-0.md) says; a copy of someone else's text or code stays under its
author's terms, not those.

## Decision

Every text and every line of code in the handbook is written for it.

- A source is explained in the handbook's own words, linked and credited, whatever its licence: a source that states
  none, such as lft's write-ups and videos of his productions, and one with an open licence alike. No text is quoted
  from a source beyond a title or a name.
- A technique from a production is reproduced by a snippet written from scratch, from the explanation of how it works,
  never from the production's code, its `.prg` or a disassembly of either.
- Nothing comes from a Commodore ROM image, listing or disassembly. A fact about the KERNAL or BASIC comes from a source
  in the catalogue that is none of those.
- A fact, such as a register's address, a cycle count or a chip's behaviour, is stated as a fact, credited to the source
  it came from, and shown by the article's snippet where a snippet can show it.
- Each article ends with a `## Sources` section that links and credits each source it draws on, each one an entry in
  the catalogue of sources planned in [#5](https://github.com/NCodeGroup/c64-handbook/issues/5).

## Options considered

- Copy with credit where a source's licence allows it. Rejected: each copy keeps its source's terms, so a file would mix
  licences and a reader couldn't tell which covers a paragraph.
- Ask each author for permission to copy. Rejected: each copy would still carry its author's terms, which differ from
  ADR-1003's.
- Link to sources without explaining them. Rejected: the handbook would be an index, not a handbook.
- Everything written for the handbook (chosen).

## Consequences

- A teardown, such as [#9](https://github.com/NCodeGroup/c64-handbook/issues/9)'s of Nine or
  [#10](https://github.com/NCodeGroup/c64-handbook/issues/10)'s of Rodents in the Attic, explains each technique in the
  handbook's words and writes and verifies its snippets from scratch.
- A review checks each article's `## Sources` section against the catalogue, and that no passage or code follows a
  source's.
- An agent that writes an article reads its sources and writes in its own words; it never pastes from them.

## References

- [#3](https://github.com/NCodeGroup/c64-handbook/issues/3), the story that records the handbook's design
- [#5](https://github.com/NCodeGroup/c64-handbook/issues/5)
- [#9](https://github.com/NCodeGroup/c64-handbook/issues/9)
- [#10](https://github.com/NCodeGroup/c64-handbook/issues/10)
- [Nine Explained](https://www.linusakesson.net/scene/nine/explanation.php)
- [Rodents in the Attic](https://www.linusakesson.net/scene/rodents-in-the-attic/index.php)
- [NCodeGroup/c64-roms](https://github.com/NCodeGroup/c64-roms)
- [17 U.S.C. § 102(b)](https://www.law.cornell.edu/uscode/text/17/102)
- [ADR-1003](1003-code-is-mit-and-text-is-cc-by-4-0.md): Code is MIT and text is CC BY 4.0
