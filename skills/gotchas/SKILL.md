---
name: gotchas
description: Use when Commodore 64 code misbehaves in a way that catches programmers new to the machine, such as a timed loop that drifts on bad lines, timing that differs between PAL and NTSC, a write that lands in RAM under the I/O area or a VIC-II bank that shows the character ROM, or a raster interrupt that clashes with the KERNAL's. Points at C64 Handbook's gotchas and their verified 64tass snippets.
---

# Gotchas

C64 Handbook's articles on the pitfalls that catch a programmer new to the machine, each with the trap and its fix.
Read the article that fits the task before you write the code, and start from its snippet: each snippet is 64tass
source that CI assembles and runs on NCode C64, and its article's front matter says which chips, video standards
and cycle counts it holds for. This skill only points at them; the article is the text to follow, and its Sources
section says where each fact comes from.

Each link below is relative to this skill's folder, `${CLAUDE_SKILL_DIR}`.

- [Gotchas](../../gotchas/README.md): every gotcha, one line each.
- [Bad lines](../../gotchas/badlines/README.md): the lines on which the VIC-II takes 40 to 43 cycles from the CPU,
  and how a timed loop allows for them.
  - [badlines.asm](../../gotchas/badlines/badlines.asm): a stripe that jumps at each bad line under a loop of 63
    cycles a round, and stands still once the loop gives each bad line a short round.
- [PAL and NTSC timing](../../gotchas/pal-and-ntsc/README.md): the lines and cycles of each VIC-II, what breaks
  when code timed for one runs on the other, and how to tell them apart at the start.
  - [pal-ntsc.asm](../../gotchas/pal-and-ntsc/pal-ntsc.asm): a loop timed for NTSC that drifts along each PAL line,
    then the loop the start picked, which stands still.
- [$01 and the VIC-II's banks](../../gotchas/processor-port-and-banks/README.md): what the processor port maps in
  and out, which 16 KB bank the VIC-II sees, and where it sees the character ROM instead of RAM.
  - [banks.asm](../../gotchas/processor-port-and-banks/banks.asm): a write to `$D020` that goes to RAM, and sprites
    that collide in bank 0, where the VIC-II sees the character ROM, and not in bank 1.
- [The KERNAL's interrupt](../../gotchas/kernal-interrupt/README.md): what it does on each tick, and how a program
  switches its tick off and chains to it from a raster interrupt.
  - [tick-on.asm](../../gotchas/kernal-interrupt/tick-on.asm): the trap, the KERNAL's tick left on, so the clock
    moves twice in one frame.
  - [tick-off.asm](../../gotchas/kernal-interrupt/tick-off.asm): the fix, its tick switched off, so the clock moves
    once, on the raster interrupt.
