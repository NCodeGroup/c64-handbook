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

Timed code has to know how many cycles of a line it keeps, and the sprites that are on decide that. A PAL line has
63 cycles, up to 16 of which the VIC-II can take for sprites. For code that only reads, a line costs:

- nothing with no sprite on;
- 5 cycles with one sprite: 3 of warning and 2 for the sprite's fetch;
- 7 cycles with two adjacent sprites, such as 0 and 1: the warning once, then 2 for each sprite.

The warning is there because the 6510 can't be stopped on the spot. It ignores RDY while it writes, and it makes at
most 3 writes in a row, so the VIC-II pulls BA low 3 cycles before it needs the bus. Through those 3 cycles the CPU
runs on as long as it writes, and it halts at its first read. Once it is halted the VIC-II keeps the bus for as
long as it needs, so a second sprite straight after the first needs no warning of its own.

A write that falls in the warning is an exception to the counts above: the CPU makes it, and the halt comes only at
the read after it. A loop timed to the cycle where sprite DMA starts has to allow for that, and the frame below has
a row where it happens.

## Neighbours that keep a sprite's timing

The timing of a line stays the same when a sprite comes and goes only if both of its neighbours, the sprites
numbered one lower and one higher, stay on. Take sprite 1, between 0 and 2. With 0 and 2 on, the VIC-II would have
to hand the bus back after sprite 0's fetch and warn the CPU again 3 cycles before sprite 2's, and the gap between
the two fetches is too short for that. So it keeps the bus through the slot sprite 1 would have used, and cycles 60
and 61 go to the VIC-II whether sprite 1 is on or off. The warning and the three slots take 9 cycles of the line,
and the CPU keeps 54 of its 63, wherever sprite 1 is.

That sets the limits. Sprites 0 and 7 have a neighbour on one side only, so no pair of neighbours protects them.
The most that can come and go is three sprites, such as 1, 3 and 5, with 0, 2, 4 and 6 staying on.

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
  write is made, and the CPU is halted for 4 cycles of line 174. That is the exception noted above, and the one row of
  the frame where it shows. CI checks the frame, not this trace.

The frame shows these edges only on the 6569, as NCode C64 runs it. Nothing here is claimed for NTSC, the 8565 or real
hardware.

## Triple-height sprites by sprite crunch

This technique is described from the write-up, and nothing here verifies it. Nine wants sprites three times their
height with no write to their Y registers, `$D001`, `$D003` and so on to `$D00F`, in the timed code. In the part of
the demo in the upper border it gets four such sprites by crunching each of them once, near the start of its
display.

Two facts about a sprite's data counter matter. It advances by 1 for each of the 3 bytes fetched for the sprite on a
line, and the sprite's DMA ends when the counter's base reaches 63. A crunch upsets the counter: the CPU clears the
sprite's bit in `$D017`, the register that doubles a sprite's height, in cycle 15 of a line on which the base
wouldn't be reloaded from the counter, and in cycle 16 the VIC-II loads the base with a mix of the old base and the
counter instead.

After the crunch the counter and its base are out of step. The counter goes on advancing by 3 a line, but it wraps
around twice before the sprite ends, so the sprite's data is fetched three times over and the sprite is three times
its height. The three passes read the same graphics, each a byte further on than the last, so Nine changes the
sprite pointers while the sprites are drawn, as the next section says.

## Every sprite pointer in one write to $D018

This technique is described from the write-up, and nothing here verifies it. The VIC-II reads the pointer of sprite
n from the video matrix, the part of video memory that otherwise serves a text screen, at offset `$3F8` plus n, and
`$D018` says where that matrix is. So one write to `$D018` moves every sprite pointer at once. Nine prepares sets of
pointers at different places and picks a set with that write, which costs one write where changing the pointers of
its four crunched sprites one by one would cost four.

Nine makes the write twice in the part of it that the write-up calls the device, one high up and one low down.
Together they cut the crunched sprites into three sections, one set of pointers each, so that every line of them
fetches pixels of its own. Nine puts each write on a line where the idle-graphics pattern repeats the line above,
since such a line needs no ghostbyte update, and the write takes its place.

## The one-pixel delay of a $D021 split, and the 8565's grey dot

This technique is described from the write-up, and nothing here verifies it. Three facts set up the problem:

- XSCROLL, the three low bits of `$D016`, moves the graphics, the ghostbyte included, to the right by 0 to 7
  pixels: the far left at 0, the far right at 7.
- A background split, made by writing `$D021` partway along a line, takes effect one pixel late, at the place
  scroll position 1 puts the graphics.
- On the 8565, the newer VIC-II, each colour split brings a grey dot half a pixel wide, and splits one under another
  turn their dots into a thin grey stripe. C64-Wiki lists grey dots for the 856x VIC-IIs, the 8565 and the 8562.

The 8565 is named here as the write-up names it. Nothing here is verified on it, since NCode C64's runner accepts
the 6569 alone, so no snippet shows the delay or the dots.

Nine already covers its background splits with the gaps in its sprite graphics, and the same gaps can hide the
dots. They line up with the ghostbyte's characters, not with the CPU's cycles, and at seven of the eight scroll
positions the dot and the late split fall inside them. At position 0 they fall just outside, so the split has to
come one cycle earlier relative to the sprites. Moving all of the timed code a cycle earlier would not do: the mode
switch that changes the ghostbyte at the first digit's left edge has to stay on its cycle. So Nine keeps a second
version of the timed code for position 0, in which the split comes one cycle earlier relative to that mode switch.

## Finding the VIC-II's revision

This technique is described from the write-up, and nothing here verifies it. The revisions of the VIC-II differ by
one cycle in how long their pixel pipeline delays, so Nine has to adjust its timing by a cycle on one of them. It
finds out which revision it runs on when it starts, with sprite collision detection, and the write-up names no more
of the method than that; neither does this teardown. Together with the adjustment for scroll position 0, it gives
three versions of the timed code in all.

## The ghostbyte and the invalid mode $70

Four facts about the VIC-II explain the ghostbyte:

- In `$D011`, bit 6 is ECM, bit 5 BMM, bit 4 DEN, bit 3 RSEL and bit 7 the raster line's bit 8; `$D012` reads the
  line's low 8 bits.
- A line is a bad line only if DEN was set in some cycle of line `$30`. With no bad line the VIC-II stays in idle
  state.
- In idle state it fetches one byte, from `$3FFF`, or from `$39FF` while ECM is set, and draws it as if every
  character were 0: in text mode and in ECM its 0 bits show the background colour and its 1 bits black. Repeated
  along each line, that byte is the ghostbyte.
- The three invalid modes, ECM set with BMM or MCM, show black only.

Nine writes `$70` to `$D011`, an invalid mode, where ECM, `$50`, might seem the choice. For the ghostbyte the two act
alike, and the effect needs that. They differ at the left edge: at any scroll position but 0, XSCROLL opens a gap in
front of the first ghostbyte, and the gap shows the background colour, which may by then be the first digit's colour.
Under `$70` the whole window is black, the gap included, so the invalid mode hides it.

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
