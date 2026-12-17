---
chips: [6510, 6569]
video: [PAL]
cycles:
  raster-line-pal: 63
  sprite-fetch-cycles: 16
  ba-warning: 3
  sprite-bus: 2
  one-sprite: 5
  two-adjacent-sprites: 7
  sprites-0-and-2: 9
  loop: 54
  shift-no-sprite: 9
  shift-one-sprite: 4
  shift-two-sprites: 2
  write-in-warning: 4
  shift-write-in-warning: 5
  pipeline-difference: 1
  earlier-split: 1
verified: [ncode-c64]
---

# Nine

Nine is a demo by Linus Åkesson (lft), released at Fjälldata 2025. In his write-up
[Nine Explained](https://www.linusakesson.net/scene/nine/explanation.php) he explains how Nine makes its effect, and
this teardown goes through seven of the techniques in the handbook's own words. Three of them are reproduced by the
two snippets beside this article, [sprite-dma.asm](sprite-dma.asm) and [ghostbyte.asm](ghostbyte.asm), which CI runs
on NCode C64's 6569, the PAL VIC-II: the three-cycle warning before sprite DMA, the neighbours that keep a sprite's
timing, and the ghostbyte with the invalid mode `$70`. The other four are described from the write-up, and nothing
here verifies them.

## Sprite DMA and its three-cycle warning

The pixels of a sprite are out of the CPU's reach. The VIC-II reads them from memory itself, a line at a time, and
holds the bus while it does, so the CPU has to wait. Of the 63 cycles of a PAL line, 16 can be lost this way, and
which of them are lost depends on which sprites are on.

The VIC-II can't halt the 6510 on the spot. The 6510 ignores RDY while it writes, and it makes at most 3 writes in
a row, so the VIC-II pulls BA low 3 cycles before it needs the bus. In those 3 cycles the CPU carries on with each
write it reaches, and it halts at its first read. A sprite then takes 2 cycles of the bus, and the VIC-II can keep
the bus for the sprites that follow without a second warning. Code that only reads loses 5 cycles of the line to
one sprite, the 3 of the warning and the sprite's own 2, and 7 to two adjacent sprites, such as 0 and 1.

Timed code feels the warning in one case: a write that falls in it is still made, and the CPU halts only at the read
after it, so code timed to the cycle that meets the start of sprite DMA has to treat a write there as a special
case.

## Neighbours that keep a sprite's timing

As sprites move up and down the screen, the number of cycles the CPU keeps on a line changes, and timed code loses
its place. A sprite with an always-on neighbour on each side avoids that. Take sprites 0 and 2 on: between their
fetches the VIC-II would have to release the bus and warn again 3 cycles ahead, and a line has no room for that, so
it keeps the bus through the slot of sprite 1. Cycles 60 and 61 are lost on every line where 0 and 2 are on, whether
sprite 1 is on or not. The three sprites take 9 cycles of the line between them and leave the CPU 54, wherever
sprite 1 is.

Sprites 0 and 7 have a neighbour on one side only, so neither can be protected. At most three sprites can move
freely, such as 1, 3 and 5, between four that stay on: 0, 2, 4 and 6.

[sprite-dma.asm](sprite-dma.asm) shows it with no stable raster interrupt. The screen is blanked, so the border colour
fills every line and no line is a bad line. A loop of 54 cycles, the same as the cycles left on a line with sprites 0
and 2 on, writes white and then black to the border colour. On a line where the CPU has 54 cycles, the two edges stand
still from one line to the next; on a line where it has more, they move 8 pixels a line for each cycle more.

The snippet makes two bands of sprites:

- Band A: sprites 0 and 2 are on for 42 lines, and sprite 1 for 21 of them, inside. Sprite 1 is the sprite that moves
  between two neighbours that stay on.
- Band B: sprite 4 is on for 42 lines, and sprite 5 for 21 of them, inside. Sprite 6 is off, so sprite 5 has no
  neighbour on its far side: the unprotected case.

## What the sprite DMA frame shows

[sprite-dma.test.frame](sprite-dma.test.frame) holds the last whole frame that NCode C64 drew: its first line gives the
frame's width, height and first raster line, and each row after it is a raster line as runs of `<colour>*<pixels>`, so
`1*209 0*175` is 209 pixels of colour 1, white, and then 175 of colour 0, black. The lines below are raster lines.

- With no sprite on, in lines 90 to 99 and 143 to 170, each edge is 72 pixels, 9 cycles, to the left of the row above's,
  wrapping around the row: a line of 63 cycles less a loop of 54.
- In band A, in lines 100 to 142, the edge from black to white is at pixel 137 in every row, so it stands still. Sprite
  1's lines are among them: sprite 1 comes and goes between sprites 0 and 2, and the timing doesn't change.
- In band B, with sprite 4 alone, in lines 171 to 180 and 202 to 212, each edge is 32 pixels, 4 cycles, to the left of
  the row above's. With sprites 4 and 5 both on, in lines 181 to 201, it is 16 pixels, 2 cycles. Sprite 5 has no
  neighbour that stays on at its far side, so it changes the timing, and the more sprites are fetched, the fewer
  cycles the CPU keeps.
- Row 174's edges are 40 pixels, 5 cycles, to the left of row 173's, not 32. A trace of the run on NCode C64 shows
  why: in line 173 the loop's write of black to `$D020` falls in cycle 63, while BA is low for sprite 4, so the
  write is made, and the CPU is halted for 4 cycles of line 174. That is the special case above, and the one row of
  the frame where it shows. CI checks the frame, not this trace.

The frame shows these edges only on the 6569, as NCode C64 runs it. Nothing here is claimed for NTSC, the 8565 or real
hardware.

## Triple-height sprites by sprite crunch

This technique is described from the write-up, and nothing here verifies it. In the part of Nine in the upper border,
four sprites are crunched once, just after they appear. A sprite's height is doubled by its bit in `$D017`, and a sprite
crunch is clearing that bit in cycle 15 of a line, on a line where the sprite's data counter wouldn't advance: in cycle
16 the VIC-II then sets the counter's base to a mix of the old base and the counter, instead of the counter alone. The
counter advances by 1 for each of the 3 bytes the sprite fetches on a line, and the sprite's DMA ends when the counter's
base reaches 63.

After the crunch the sprite's internal address counters are unaligned. They advance by 3 a line, and wrap around twice
before the sprite ends, so each sprite is three times its height, and the timed code writes nothing to the Y registers,
`$D001`, `$D003` and so on to `$D00F`, to get it. Left alone, each sprite would show its graphics three times, one byte
further on at each wrap, so Nine changes the sprite pointers on the way.

## Every sprite pointer in one write to $D018

This technique is described from the write-up, and nothing here verifies it. A sprite's pointer is read from the video
matrix that `$D018` places, at its offset `$3F8` plus the sprite's number. So the sprite pointers lie in the part of
video memory that is otherwise used for characters, and the write to `$D018` that moves the characters moves them too.
With sets of pointers prepared at different places, one write to `$D018` changes all the sprites' pointers at once.

Nine writes `$D018` twice down the device, near its top and near its bottom. That makes three sections, and gives each
line a row of its own. The writes fit on lines where the idle-graphics pattern repeats the line above, so the ghostbyte
needs no update there.

## The one-pixel delay of a $D021 split, and the 8565's grey dot

This technique is described from the write-up, and nothing here verifies it. The three low bits of `$D016` are XSCROLL,
which delays the graphics by 0 to 7 pixels: from 0, far left, to 7, far right. They set the horizontal scroll of text,
and so of the ghostbyte. A background split, made by writing `$D021` in the middle of a line, takes effect one pixel
late, lined up with scroll position 1.

The 8565 is the newer VIC-II, and the write-up says each colour split on it comes with a grey dot half a pixel wide, and
splits lined up one under another make a thin grey stripe. C64-Wiki says the 856x VIC-IIs, the 8565 and the 8562, show
grey dots. The 8565 is named here as the write-up names it. Nothing here is verified on it, since NCode C64's runner
accepts the 6569 alone, so neither the dot nor the delay is shown by a snippet.

Nine hides the dots behind the gaps in its sprite graphics that hide its background splits. That works at seven of the
eight scroll positions. At position 0 the split must come one cycle earlier relative to the sprites, while the mode
switch that changes the ghostbyte at the first digit's left edge can't move, so Nine has a second version of its timed
code.

## Finding the VIC-II's revision

This technique is described from the write-up, and nothing here verifies it. The VIC-II's revisions differ by one cycle
in the delay of their pixel pipeline. Nine finds out which revision it runs on at start-up, with the sprite collision
detection, and adjusts its timing by one more cycle. With both adjustments, the scroll position and the revision, it
needs three versions of its timed code. The write-up's method is not reproduced here.

## The ghostbyte and the invalid mode $70

`$D011` holds ECM in bit 6, BMM in bit 5, DEN in bit 4, RSEL in bit 3, and bit 8 of the raster line in bit 7, and
`$D012` reads the raster line's low 8 bits. A line is a bad line only if DEN was set in some cycle of line `$30`. With
no bad line the VIC-II stays in idle state, where it reads its graphics from `$3FFF`, or from `$39FF` while ECM is set,
and shows them in the current mode as if every character were 0. In text mode and in ECM a 0 bit shows the background
colour and a 1 bit shows black. That one byte, repeated along each line, is the ghostbyte. The three invalid modes, ECM
set with BMM or MCM, show black only.

Nine writes the invalid mode `$70` to `$D011`, not ECM, `$50`. For the ghostbyte `$70` behaves as ECM, which the effect
needs. At a scroll position other than 0 a gap opens at the screen's left edge, before the first ghostbyte, where the
background colour shows, perhaps already the first digit's colour. The invalid mode covers that gap.

[ghostbyte.asm](ghostbyte.asm) shows it. It writes `%11110000` to `$3FFF` and `%11001100` to `$39FF`, sets the
background colour to white and the border colour to blue, and writes `$0C` to `$D016`: 40 columns and XSCROLL 4, so a
gap of 4 pixels opens at the window's left edge. It sets DEN only after line `$30`, so no line is a bad line and the
window shows idle graphics. In each frame it polls `$D012` and writes `$D011` four times: `$10` on line 50, `$50` on
line 110, `$70` on line 170, and `$00` when `$D012` reads 55 on line 311, where DEN is cleared again. So the window,
which opens at line 55, shows the byte at `$3FFF` in mode `$10`, the byte at `$39FF` in ECM, `$50`, and black in `$70`.
The snippet runs five frames and ends in `jmp *`.

## What the ghostbyte frame shows

[ghostbyte.test.frame](ghostbyte.test.frame) holds the last whole frame that NCode C64 drew, in the format described
above: a first line with the frame's width, height and first raster line, and then one row for each raster line as runs
of `<colour>*<pixels>`. The border is blue, colour 6, and the background white, colour 1.

- Lines 16 to 54 and 247 to 299 are blue whole: the border. The window opens at line 55 and, as RSEL is 0, runs to
  line 246, with the width of 320 pixels that CSEL 1 gives, 32 pixels in from each side of the row.
- In lines 55 to 109, mode `$10`, the window starts with a white gap of 4 pixels, the XSCROLL, and then shows the byte
  at `$3FFF`: 4 black pixels, 4 white, 39 times, and 4 black.
- In lines 110 to 169, mode `$50`, the gap is white too, and the byte at `$39FF` follows it as 2 black pixels and 2
  white, 79 times.
- In lines 170 to 246, mode `$70`, the whole window is black, with no gap: the 320 black pixels start at its left edge.

`$70` reads the byte at `$39FF` as ECM does, as Bauer's article says, but it shows it black, so the frame can't tell
whether it does. What the frame shows is that the gap is white in the first two modes and black in `$70`.

## Running the snippets

`node tools/verify-snippets.mjs teardowns/nine`, from the handbook's root, assembles both snippets, runs each on NCode
C64's 6569 and compares its last frame with its `.test.frame` file. It needs 64tass on `PATH` and the network, and CI
runs it on every pull request. Each snippet runs five frames and ends in `jmp *`, so the last whole frame is the fifth.
Nothing here is claimed for NTSC, the 8565 or real hardware.

## Sources

Each fact above was read on 2026-12-17: the write-up at its address, and the others in the NCode C64 page named beside
their source, which credits the source itself. Each source's entry in [the catalogue](../../sources/README.md) is linked
first; the date on an entry's `Read:` line is the day the source itself was read for the catalogue, not the day these
facts were read.

- Linus Åkesson (lft), [Nine Explained](../../sources/nine-explained.md), a video and an article posted on 28 February
  2025, [explanation.php](https://www.linusakesson.net/scene/nine/explanation.php), read at its address, and not
  through an NCode C64 page.
- Christian Bauer, [The MOS 6567/6569 video controller (VIC-II) and its application in the
  Commodore 64](../../sources/bauer-vic-ii-article.md), revised edition of 2024-09-29,
  [VIC-Article.txt](https://www.cebix.net/VIC-Article.txt), through
  [vic-ii-bauer.md](https://github.com/NCodeGroup/c64/blob/HEAD/docs/references/vic-ii-bauer.md).
- John West and Marko Mäkelä, [Documentation for the NMOS 65xx/85xx Instruction Set](../../sources/64doc.md) (64doc),
  1994-06-03, [64doc](https://ftp.funet.fi/pub/cbm/documents/chipdata/64doc), through
  [6510-cpu.md](https://github.com/NCodeGroup/c64/blob/HEAD/docs/references/6510-cpu.md).
- C64-Wiki, [its page VIC](../../sources/c64-wiki.md), [VIC](https://www.c64-wiki.com/wiki/VIC), through
  [vic-ii-models.md](https://github.com/NCodeGroup/c64/blob/HEAD/docs/references/vic-ii-models.md).
