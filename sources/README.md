# Sources

The catalogue of the sources C64 Handbook draws on. Each source has an entry of its own, a file in this folder, that gives its address, its author, its licence or that it states none, what the handbook may take from it and the date it was read. An article's `## Sources` section links the entry of each source it draws on ([ADR-1004](../docs/decisions/1004-the-handbooks-text-and-code-are-written-for-it.md)).

Whatever a source's licence, the handbook takes from it only facts and techniques, explained in the handbook's own words, linked and credited: never a source's text beyond a title or a name, its code, a production's program files or a disassembly of them, and nothing from a Commodore ROM image, listing or disassembly ([ADR-1004](../docs/decisions/1004-the-handbooks-text-and-code-are-written-for-it.md)).

The text in this folder is licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), and any fenced code block in it under the [MIT License](../LICENSE.txt) ([ADR-1003](../docs/decisions/1003-code-is-mit-and-text-is-cc-by-4-0.md)).

## Entries

Linus Åkesson's (lft's) explanations of his C64 productions:

- [Nine Explained](nine-explained.md): the trick behind Nine, in a video and an article.
- [Rodents in the Attic](rodents-in-the-attic.md): the demo's page, with a video that explains it.
- [Perpetual Fragility](perpetual-fragility.md): a snowstorm of more than a thousand flakes, explained in writing.
- [A Mind Is Born](a-mind-is-born.md): a tour of a 256-byte demo, under CC BY-NC-SA 4.0.
- [Massively Interleaved Sprite Crunch](massively-interleaved-sprite-crunch.md): the sprite effect of Lunatico's greetings part, in an article.
- [Rain Effect Explained](rain-effect-explained.md): Lunatico's bumpmapped rain, in a video.
- [Quondam Tunneling Explained](quondam-tunneling-explained.md): a full-screen 3D tunnel, in a video.
- [Safe VSP](safe-vsp.md): the cause of the VSP crash, in the demo's scroller text.
- [Machine Yearning](machine-yearning.md): an outline of a musicdisk for two SID chips, under CC BY-NC 4.0.

References:

- [Codebase64](codebase64.md): a wiki of C64 programming.
- [Sprite multiplexing](cadaver-sprite-multiplexing.md): Lasse Öörni's (Cadaver's) article on showing more than eight sprites.
- [C64-Wiki](c64-wiki.md): an encyclopedia of the C64, under the GFDL.
- [The MOS 6567/6569 video controller (VIC-II) and its application in the Commodore 64](bauer-vic-ii-article.md): Christian Bauer's reference to the VIC-II.
- [The 64tass reference manual](64tass-manual.md): the manual of the assembler every snippet is written for.
- [Documentation for the NMOS 65xx/85xx Instruction Set](64doc.md): John West and Marko Mäkelä's document on the 65xx instructions, their timing and the 6510's processor port.
- [The C64 PLA Dissected](pla-dissected.md): Thomas Giesel's study of the PLA that decides the C64's memory map, under CC BY-SA 3.0.
- [MOS 6526 Complex Interface Adapter (CIA) datasheet](mos-6526-cia-datasheet.md): the datasheet of the CIA, in a recreated PDF.
- [Commodore 64 Programmer's Reference Guide](c64-programmers-reference-guide.md): Commodore's guide to programming the C64, with the KERNAL's routines.

## Adding an entry

An entry is a file `sources/<slug>.md`, its slug a short name for the source in lowercase kebab case, such as `nine-explained` or `bauer-vic-ii-article`. It opens with the source's title as its `# ` heading, then these five lines, in this order:

- `- Address: <https://…>`: the address the source was read at.
- `- Author: …`: who wrote it.
- `- Licence: …`: the licence the source states, linked, or `None stated`.
- `- May take: …`: what the handbook may take from it, as ADR-1004 allows.
- `- Read: yyyy-MM-dd`: the day it was read.

A paragraph after them says what the source covers, in the handbook's own words. Each entry is listed under Entries, one line each. The story that adds an article adds an entry for each source it draws on that has none ([ADR-1007](../docs/decisions/1007-each-story-adds-one-article-with-its-snippets-and-tests.md)).

## Teardown queue

The teardowns to write, in order, each from the source it names; one marked written links its article:

1. Nine, from [Nine Explained](nine-explained.md): [#9](https://github.com/NCodeGroup/c64-handbook/issues/9), written, [teardowns/nine/](../teardowns/nine/README.md).
2. Rodents in the Attic, from the explanation video on [its page](rodents-in-the-attic.md): [#10](https://github.com/NCodeGroup/c64-handbook/issues/10), written from its page alone, without the video's techniques, [teardowns/rodents-in-the-attic/](../teardowns/rodents-in-the-attic/README.md).
3. Perpetual Fragility, from [Perpetual Fragility](perpetual-fragility.md).
4. A Mind Is Born, from [A Mind Is Born](a-mind-is-born.md).
5. Lunatico's greetings part, from [Massively Interleaved Sprite Crunch](massively-interleaved-sprite-crunch.md).
6. Quondam Tunneling, from [Quondam Tunneling Explained](quondam-tunneling-explained.md).
7. Lunatico's rain effect, from [Rain Effect Explained](rain-effect-explained.md).
8. Safe VSP, from [Safe VSP](safe-vsp.md).
