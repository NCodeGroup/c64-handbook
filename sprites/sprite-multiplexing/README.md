---
chips: [6510, 6526, 6569]
video: [PAL]
cycles:
  raster-line-pal: 63
  sprite-dma-per-sprite: 2
  sprite-ba-lead: 3
  bad-line-min: 40
  bad-line-max: 43
  setup: 3353
verified: [ncode-c64]
---

# Multiplexing more than eight sprites

Multiplexing gives more than eight sprites on one screen: each of the VIC-II's eight is reused further down the
screen, from raster interrupts, once the beam has passed its last use. It holds for the 6569, the PAL VIC-II, as
NCode C64 runs it. The snippet beside this article, [multiplex.asm](multiplex.asm), draws sixteen sprites in two bands
with the eight.

## How the VIC-II shows a sprite

The VIC-II has eight sprites, 0 to 7. `$D000 + 2n` holds the low 8 bits of sprite n's X position and `$D001 + 2n` its
Y position; `$D010` holds bit 8 of each X position, `$D015` turns each sprite on and `$D027 + n` is sprite n's colour.
The VIC-II reads sprite n's pointer from the video matrix's base plus `$3F8 + n`, and the sprite's 63 bytes from the
pointer times 64 in its bank. Bits 7 to 4 of `$D018` give the video matrix's base in steps of `$0400`, so `$10` puts it
at `$0400` and the pointers at `$07F8` to `$07FF`; block 13 is `$0340` to `$037E`. All of this is Bauer's, not verified
here.

The Y position is read only to start a use. In cycles 55 and 56 of each line, for each sprite that is on and whose Y
position equals the low 8 bits of the raster line, the VIC-II starts the sprite's DMA if it is off; in cycle 58 it
turns the sprite's display on. The DMA reads 3 bytes a line, and in cycle 16 it stops once all 63 are read: 21 lines.
This is Bauer's, not verified here. A sprite's Y position is one less than the first line it shows on, and the frame
checks that: the snippet's sprite 0 has Y position 70, and the frame shows it on lines 71 to 91, 21 lines.

Cadaver adds that a sprite's Y position may be written as soon as its previous use has started, without cutting that
use, while a shape or colour written while the old use is still drawn changes what is drawn. This is Cadaver's, not
verified here.

## Sorting the sprites by Y

A multiplexer keeps its sprites in order of Y, the highest on the screen first, so that the interrupts that reuse the
eight come in order down the screen. It deals the sorted sprites out to the eight in rotation: sorted sprites 0 to 7
take sprites 0 to 7, sorted sprite 8 takes sprite 0 again, and the rotation goes on. A game moves its sprites, so it
sorts them again each frame, and it can sort for the next frame while the interrupts still show the current one. This
is Cadaver's, not verified here.

The snippet's sixteen X and Y positions are in the tables `xpos` and `ypos`, unsorted. Its sprites don't move, so its
setup sorts them once: it inserts each into `xsorted` and `ysorted`, 16 bytes each of RAM at `$C300` and `$C310`, in
order of Y. The sorted sprite k goes on sprite k mod 8. The setup sets the colours 1 to 8 once, so each sprite keeps its
colour for both its uses, and every X position is 32 to 242.

## Reusing a sprite once the beam has passed it

The technique is Cadaver's "just after the old sprite". The eight get their first uses from an interrupt at the top of
the screen. Then, once the beam is on the line below a sprite's last line, the sprite's registers are written for its
next use. The Y position goes last: a reuse that is late, or too close to the old use, then fails to show, instead of
showing wrong. This is Cadaver's, not verified here.

In the snippet, the interrupt on line 20, above every sprite, writes the first eight. Then, for each next k, it takes
the line after the last line of sprite k mod 8's previous use, `ysorted - 8 + k` plus 22. It writes the sprite at once
if the beam has reached that line, and else sets `$D012` to it and returns. After k = 15 it sets line 20 again. `show`
writes the X position and then the Y position, last.

```asm
when    lda ysorted-8,x         ; the Y position of the last use of sprite x mod 8
        clc
        adc #22                 ; the line after that use's 21 lines
        cmp $d012
        bcc reuse               ; the beam has passed it already
        beq reuse
        sta $d012               ; else come back on that line
        stx due
        jmp leave
```

## How close two uses of one sprite can be

By the rule that the Y position starts a use, and the use runs 21 lines, a new use's Y position must be at least 21
more than the old one's. Cadaver gives the same limit: a multiplexer rejects a sprite less than 21 lines below the last
use of the sprite it would take, or wrong graphics show. Cadaver also says that the Y position may be written early,
but a shape or colour must wait for the old use to end. Both are the sources', not verified here. The snippet writes
both positions together, after the old use's last line.

In the snippet each sprite's two uses are 30 apart in Y: 70 + 3n and 100 + 3n. The reuse of sprite n is asked for line
92 + 3n, 8 lines before line 100 + 3n, whose cycles 55 and 56 must find the new Y position. The frame checks that this
works: it shows each sprite's two uses, with 9 empty lines between, both whole.

## What bad lines and sprite DMA cost the rewrite

The 6569 draws 312 lines of 63 cycles. A sprite whose DMA is on takes 2 cycles of the bus a line, and the VIC-II pulls
BA low 3 cycles before it takes the bus; in those 3 cycles the CPU may write, but it stops at its first read. A bad
line is a line from `$30` to `$F7` whose low 3 bits equal YSCROLL, bits 0 to 2 of `$D011`, once DEN, bit 4 of `$D011`,
was set in some cycle of line `$30`; it stops the CPU for 40 to 43 cycles. These are Bauer's figures, not verified
here.

The snippet's YSCROLL is 3, so its bad lines are the lines 51 to 243 whose low 3 bits are 3. Among the reuse lines, 92
to 113, the interrupt for line 107 is asked for on a bad line, and the one for line 98 runs into line 99, a bad line.
The frame shows every second use whole, so each rewrite landed in time on NCode C64 with the bad lines and the sprites'
DMA under it. The cycles lost are not measured.

## When too many sprites share a band of lines

No more than eight sprites can show on one raster line. The 21-line rule above is how a multiplexer keeps to that: it
rejects a sprite that fails the rule, because it would otherwise show wrong graphics. By the rule that the Y position
starts a use, a Y position written after cycles 55 and 56 of its line shows nothing in that frame, and the Y position
written last keeps such a reuse from showing wrong. These are the sources', not verified here. The snippet's reuses are
all 30 lines apart, so it never meets this.

## What the frame shows

[multiplex.test.frame](multiplex.test.frame) holds the last whole frame that NCode C64 drew: its first line gives the
frame's width, height and first raster line, and each row after it is a raster line as runs of `<colour>*<pixels>`. Its
first line is `#ncode-c64-frame 384 284 16 104`. The rows of lines 16 to 70 and 143 to 299 are `0*384`, empty. A sprite
at X position x fills the frame's columns x + 8 to x + 31, counting the row's first pixel as column 0, and a sprite at
Y position y the rows of lines y + 1 to y + 21.

Sprite n's first use is at X 32 + 28n, Y 70 + 3n, on lines 71 + 3n to 91 + 3n; its second is at X 46 + 28n, Y 100 + 3n,
on lines 101 + 3n to 121 + 3n; both are in colour n + 1. So the first band covers lines 71 to 112 and the second
lines 101 to 142. Four rows of the frame show where the sprites are. Line 71 is `0*40 1*24 0*320`: 40 empty pixels,
then 24 in colour 1, the first row of sprite 0's first use, alone on its line. Line 89 is
`0*40 1*24 0*4 2*24 0*4 3*24 0*4 4*24 0*4 5*24 0*4 6*24 0*4 7*24 0*152`: the first uses of sprites 0 to 6 side by side,
each 4 pixels from the next. Line 101 is `0*54 1*24 0*74 5*24 0*4 6*24 0*4 7*24 0*4 8*24 0*124`: colour 1 is the second
use of sprite 0, and colours 5 to 8 are the first uses of sprites 4 to 7, which are still being drawn. Line 140 is
`0*250 8*24 0*110`: the second use of sprite 7, alone again. No two sprites share a pixel.

Each colour is on screen twice, once for each use of its sprite. Colour 0 is black, 1 white, 2 red, 3 cyan, 4 pink,
5 green, 6 blue, 7 yellow and 8 orange, as Bauer gives them.

The setup writes `$D011 = $7B`, which sets DEN, RSEL, ECM and BMM and a YSCROLL of 3. With ECM and BMM, bits 6 and 5 of
`$D011`, set and MCM, bit 4 of `$D016`, clear, the VIC-II is in an invalid mode that draws its window black, and
sprites still show over it. The border is black too, because the verify tool starts every VIC-II register at 0, so the
border's colour, `$D020`, is 0. The display must be on, because with DEN clear the border covers the whole frame and
hides every sprite: the border is drawn over the sprites, and the vertical border opens at the window's top only while
DEN is set. With RSEL set the window's lines are 51 to 250, and with CSEL, bit 3 of `$D016`, clear its first X position
is 31; the sprites' X positions and lines lie inside it. These are Bauer's, not verified here.

## What it costs

The snippet takes `$C000` to `$C10D`, 270 bytes, the tables at `$C300` to `$C31F`, the shape at `$0340` to `$037E`, the
pointers at `$07F8` to `$07FF`, the RAM under the KERNAL and the vector at `$FFFE`. A frame takes at most nine
interrupts. The setup, from `sei` to the first `jmp loop`, the sort included, takes 3353 cycles, which
[multiplex.test.json](multiplex.test.json) checks.

The setup also sets what the snippet doesn't leave to the reset, each fact the source's, not verified here:

- The VIC-II sees one 16 KB bank of memory, which bits 0 and 1 of CIA 2's port A choose, inverted.
- `$DD02` is CIA 2's data direction register for port A, where a 1 makes a line an output, and with bits 0 and 1 of
  `$DD00` both 1 the VIC-II's bank is bank 0, `$0000` to `$3FFF`.
- Writing `$DC0D` or `$DD0D` with bit 7 clear clears each interrupt mask bit written as 1, so `$7F` turns off all five,
  and reading it clears what it holds.
- `$00` is the data direction of the 6510's port and `$01` its data, and `$2F` makes the memory lines outputs.
- With `$01 = $35` and no cartridge, the CPU sees RAM at `$E000` to `$FFFF` and the I/O at `$D000` to `$DFFF`, so
  `$FFFE` and `$FFFF` are RAM.

## Running the snippet

`node tools/verify-snippets.mjs sprites/sprite-multiplexing`, from the handbook's root, assembles the snippet, runs it
on NCode C64's 6569 and compares the last frame and the setup's cycles with the two files above. It needs 64tass on
`PATH` and the network, and CI runs it on every pull request. Nothing here is claimed for NTSC, the 8565 or real
hardware.

## Sources

Each fact above from Bauer, West and Mäkelä, Giesel or the CIA datasheet was read on 2026-12-17 in the NCode C64 page
beside that source, which credits the source itself; each fact from C64-Wiki or Cadaver was read that day in the source
itself. Each source's entry in [the catalogue](../../sources/README.md) is linked first; the date on an entry's `Read:`
line is the day the source itself was read for the catalogue, not the day these facts were read.

- Christian Bauer, [The MOS 6567/6569 video controller (VIC-II) and its application in the
  Commodore 64](../../sources/bauer-vic-ii-article.md), revised edition of 2024-09-29,
  [VIC-Article.txt](https://www.cebix.net/VIC-Article.txt), through
  [vic-ii-bauer.md](https://github.com/NCodeGroup/c64/blob/HEAD/docs/references/vic-ii-bauer.md).
- John West and Marko Mäkelä, [Documentation for the NMOS 65xx/85xx Instruction Set](../../sources/64doc.md) (64doc),
  1994-06-03, [64doc](https://ftp.funet.fi/pub/cbm/documents/chipdata/64doc), through
  [6510-processor-port.md](https://github.com/NCodeGroup/c64/blob/HEAD/docs/references/6510-processor-port.md).
- Thomas Giesel, [The C64 PLA Dissected](../../sources/pla-dissected.md), revision 1.1, 2012-12-24,
  [c64_pla_dissected_r1.1_a4ds.pdf](https://mirrors.nic.funet.fi/pub/cbm/documents/chipdata/c64_pla_dissected_r1.1_a4ds.pdf),
  through [c64-memory-map.md](https://github.com/NCodeGroup/c64/blob/HEAD/docs/references/c64-memory-map.md).
- [MOS 6526 Complex Interface Adapter (CIA) datasheet](../../sources/mos-6526-cia-datasheet.md), recreated PDF,
  [mos_6526_cia_recreated.pdf](https://6502.org/documents/datasheets/mos/mos_6526_cia_recreated.pdf), through
  [cia-6526.md](https://github.com/NCodeGroup/c64/blob/HEAD/docs/references/cia-6526.md).
- C64-Wiki, [CIA](../../sources/c64-wiki.md), [the page](https://www.c64-wiki.com/wiki/CIA), under the GFDL.
- Lasse Öörni (Cadaver), [Sprite multiplexing](../../sources/cadaver-sprite-multiplexing.md),
  [sprite.html](https://cadaver.github.io/rants/sprite.html), which states no licence and no date.
