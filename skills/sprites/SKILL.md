---
name: sprites
description: Use when writing Commodore 64 code that shows sprites, above all more than the VIC-II's eight at once by multiplexing them from raster interrupts, or when multiplexed sprites flicker, vanish or tear. Points at C64 Handbook's sprite articles and their verified 64tass snippets.
---

# Sprites

C64 Handbook's articles on sprites, their priorities and collisions, and multiplexing more than eight. Read the
article that fits the task before you write the code, and start from its snippet: each snippet is 64tass source
that CI assembles and runs on NCode C64, and its article's front matter says which chips, video standards and cycle
counts it holds for. This skill only points at them; the article is the text to follow, and its Sources section
says where each fact comes from.

Each link below is relative to this skill's folder, `${CLAUDE_SKILL_DIR}`.

- [Sprites](../../sprites/README.md): every article on sprites, one line each.
- [Multiplexing more than eight sprites](../../sprites/sprite-multiplexing/README.md): sorting the sprites by their
  Y positions and reusing each from a raster interrupt once the beam has passed it, how close two uses of one
  sprite can be, what bad lines and sprite DMA cost that code, and what happens when too many sprites share a band
  of lines.
  - [multiplex.asm](../../sprites/sprite-multiplexing/multiplex.asm): sixteen sprites in two bands, drawn with the
    VIC-II's eight.
