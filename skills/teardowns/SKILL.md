---
name: teardowns
description: Use when studying how lft's Nine, a Commodore 64 demo, does its effects, such as its sprite DMA timing, sprite crunch, sprite pointer and background-colour splits and the ghostbyte, or when looking for what C64 Handbook says about lft's Rodents in the Attic. Points at C64 Handbook's teardowns and the verified 64tass snippets of Nine's sprite DMA timing and ghostbyte.
---

# Teardowns

C64 Handbook's explanations of productions, such as demos, and of how their techniques work, each in the
handbook's own words from the production's write-up or page, and none with the production's code. Read the
teardown that fits the task before you write the code, and start from its snippets: each snippet is 64tass source
that CI assembles and runs on NCode C64, and its teardown's front matter says which chips, video standards and cycle
counts it holds for. This skill only points at them; the teardown is the text to follow, and its Sources section
says where each fact comes from.

Each link below is relative to this skill's folder, `${CLAUDE_SKILL_DIR}`.

- [Teardowns](../../teardowns/README.md): every teardown, one line each.
- [Nine](../../teardowns/nine/README.md): how lft's demo Nine times its sprite DMA around the VIC-II's three-cycle
  warning, makes sprites three times their height by sprite crunch, switches every sprite pointer with one write
  to `$D018`, places its `$D021` splits, finds the VIC-II's revision and uses the invalid mode `$70` with the
  ghostbyte. Only the sprite DMA timing and the ghostbyte have snippets: the article describes the other techniques
  from the write-up, and nothing verifies them.
  - [sprite-dma.asm](../../teardowns/nine/sprite-dma.asm): sprite DMA taking cycles from a timed loop, and the
    neighbours that keep a sprite's timing as it comes and goes.
  - [ghostbyte.asm](../../teardowns/nine/ghostbyte.asm): the ghostbyte in a display window with no bad line, and
    the invalid mode `$70`, which makes it black.
- [Rodents in the Attic](../../teardowns/rodents-in-the-attic/README.md): lft's small demo, introduced from its
  page and linked to the video in which he explains it; it names none of the demo's techniques and has no snippet.
