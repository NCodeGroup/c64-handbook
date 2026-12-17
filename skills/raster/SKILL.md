---
name: raster
description: Use when writing or debugging Commodore 64 code that runs from a raster interrupt or is timed to the cycle on a raster line, such as colour splits, or when a raster effect jitters from one frame to the next. Points at C64 Handbook's raster articles and their verified 64tass snippets.
---

# Raster

C64 Handbook's articles on raster interrupts and timing to the cycle. Read the article that fits the task before you
write the code, and start from its snippet: each snippet is 64tass source that CI assembles and runs on NCode C64,
and its article's front matter says which chips, video standards and cycle counts it holds for. This skill only
points at them; the article is the text to follow, and its Sources section says where each fact comes from.

Each link below is relative to this skill's folder, `${CLAUDE_SKILL_DIR}`.

- [Raster](../../raster/README.md): every article on raster interrupts and timing, one line each.
- [A stable raster interrupt](../../raster/stable-raster-interrupt/README.md): code that starts on the same cycle
  of its raster line, whichever instruction the interrupt came in, through a second interrupt and a compare of the
  raster line.
  - [stable-raster.asm](../../raster/stable-raster-interrupt/stable-raster.asm): five splits whose first interrupts
    land on five cycles and whose colours all change on one.
