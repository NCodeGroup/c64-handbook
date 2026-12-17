---
chips: [6510, 6569]
video: [PAL]
cycles:
  raster-line-pal: 63
  ba-warning: 3
  bad-line-min: 40
  bad-line-max: 43
  bad-line-in-snippet: 43
  bad-line-round: 20
  bad-line-group-cpu: 461
  bad-line-group: 504
verified: [ncode-c64]
---

# Bad lines

A bad line takes between 40 and 43 cycles from the CPU, so a loop timed to count a line's 63 cycles loses its place at
every bad line, and timed code must allow for it. It holds for the 6569, the PAL VIC-II, as NCode C64 runs it. The
snippet beside this article, [badlines.asm](badlines.asm), shows the trap, a loop that ignores bad lines, and the fix,
a loop that gives each bad line a short round.

## What makes a line a bad line

A bad line is a raster line from `$30` to `$F7` whose low 3 bits equal YSCROLL, bits 0 to 2 of `$D011`, provided DEN,
bit 4 of `$D011`, was set in some cycle of line `$30`. On a bad line the VIC-II reads the video matrix and the colour
RAM in cycles 15 to 54, which is 40 cycles more than on a line that isn't bad. It pulls BA low 3 cycles before it takes
the bus; in those 3 cycles the CPU may write, but it stops at its first read. A bad line stops the CPU for 40 to 43
cycles. With DEN clear the vertical border never opens. All of this is Bauer's, not verified here.

With YSCROLL 3, as in the snippet, the bad lines are every eighth line from 51 to 243.

## The trap: a loop that counts 63 cycles on every line

The first band of the snippet is a loop whose round takes 63 cycles, one line's worth. Each round writes white and then
black to `$D020`, the border colour, which draws a white stripe 48 pixels wide, and a round is 63 cycles long, so on a
line of 63 cycles the stripe stays at the same place line after line. A bad line doesn't have 63 cycles for the CPU, so
the stripe moves: it stands still between bad lines and jumps at each one.

```asm
trap    ldx #2
t1      dex
        bne t1
        lda #1
        sta $d020               ; white
        lda #0
        sta $d020               ; black
        ldx #6
t2      dex
        bne t2
        nop
        nop
        dey
        bne trap                ; 63 cycles a round, as if every line had 63 for the CPU
```

The frame shows how far it jumps: 344 pixels, 43 cycles, later at each bad line, the stripe wrapping round the line.
It is 43, not fewer, because the loop reads when BA goes low, and the CPU stops at its first read. The loop loses the
most cycles a bad line can take.

## The fix: a short round for each bad line

The second band doesn't count each line as 63 cycles. It counts the lines in groups of eight: seven lines that aren't
bad lines, each a round of 63 cycles, and then a short round of 20 cycles, which leaves the bad line the other 43. A
group is 7 × 63 + 20 = 461 cycles for the CPU, and with the bad line's 43 it is 504 cycles, eight lines of 63, so every
group starts at the same cycle of its line and the stripe stands still. The bad lines themselves are black, because the
short round writes nothing.

A bad line takes 43 cycles from this loop only because it reads when BA goes low. A loop that writes when BA goes low
loses fewer cycles, by Bauer's account, which is not verified here, so its short round would need another length.

## What the frame shows

[badlines.test.frame](badlines.test.frame) holds the last whole frame that NCode C64 drew: its first line gives the
frame's width, height and first raster line, and each row after it is a raster line as runs of `<colour>*<pixels>`. Its
first line is `#ncode-c64-frame 384 284 16 104`. The 284 rows are lines 16 to 299, each 384 pixels, and 8 pixels make a
cycle, as Bauer gives it, so a line of 63 cycles is 504 pixels, of which the frame shows 384. Colour 0 is black and
colour 1 is white.

The rows of lines 16 to 59 are `0*384`, empty. In the first band, lines 60 to 66 are `0*113 1*48 0*223`: the stripe
after 113 black pixels. Line 67, a bad line, is black. After it the stripe is after -47 pixels, so that only its last
pixel shows, on lines 68 to 74; then after 297 on lines 76 to 82, after 137 on lines 84 to 90, after -23 on lines 92 to
98 and after 321 on lines 100 to 102. Each of those is 344 pixels, 43 cycles, later than the one before, wrapping round
the line. The bad lines 75 and 99 each show the stripe's end, and a long one: 75 is `1*345 0*39` and 99 is
`1*369 0*15`; the bad lines 67, 83 and 91 are black. Lines 103 to 107 are black.

In the second band, lines 108 to 146 are `0*169 1*48 0*167` on every line but the bad lines 115, 123, 131 and 139,
which are `0*384`. All the other lines are black. The stripe stands still, and each bad line takes its 43 cycles without
moving it.

The snippet sets DEN during line `$30` only, and clears it on the next line. DEN set in line `$30` gives the frame its
bad lines. DEN clear after that keeps the vertical border closed, so the border colour fills the frame, and the stripe,
written to `$D020`, shows on every line, as the frame has it. A bad line's condition is fixed once line `$30` has seen
DEN set, so the bad lines stay.

## Running the snippet

`node tools/verify-snippets.mjs gotchas/badlines`, from the handbook's root, assembles the snippet, runs it on NCode
C64's 6569 and compares the last frame with the file above. It needs 64tass on `PATH` and the network, and CI runs it
on every pull request. Nothing here is claimed for NTSC, the 8565 or real hardware.

## Sources

Each fact above from Bauer or from West and Mäkelä was read on 2026-12-17 in the NCode C64 page beside that source,
which credits the source itself. Each source's entry in [the catalogue](../../sources/README.md) is linked first; the
date on an entry's `Read:` line is the day the source itself was read for the catalogue, not the day these facts were
read.

- Christian Bauer, [The MOS 6567/6569 video controller (VIC-II) and its application in the
  Commodore 64](../../sources/bauer-vic-ii-article.md), revised edition of 2024-09-29,
  [VIC-Article.txt](https://www.cebix.net/VIC-Article.txt), through
  [vic-ii-bauer.md](https://github.com/NCodeGroup/c64/blob/HEAD/docs/references/vic-ii-bauer.md).
- John West and Marko Mäkelä, [Documentation for the NMOS 65xx/85xx Instruction Set](../../sources/64doc.md) (64doc),
  1994-06-03, [64doc](https://ftp.funet.fi/pub/cbm/documents/chipdata/64doc), through
  [6510-cpu.md](https://github.com/NCodeGroup/c64/blob/HEAD/docs/references/6510-cpu.md).
