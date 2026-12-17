---
chips: [6510, 6569]
video: [PAL, NTSC]
cycles:
  raster-line-pal: 63
  raster-line-ntsc: 65
  raster-line-old-ntsc: 64
  frame-pal: 19656
  frame-ntsc: 17095
  frame-old-ntsc: 16768
  drift-per-line: 2
verified: [ncode-c64, sources]
---

# PAL and NTSC timing

A PAL VIC-II, the 6569, draws 312 lines of 63 cycles; the NTSC 6567R8 draws 263 lines of 65, and the older 6567R56A 262
of 64. Code timed for one standard's line or frame drifts or runs at another rate on the other. The snippet beside this
article, [pal-ntsc.asm](pal-ntsc.asm), is verified on the 6569 alone: it shows a loop timed for NTSC drifting on PAL,
and a start that picks the right loop. What this article says of NTSC is the sources', not verified here.

## Lines and cycles on each VIC-II

| VIC-II | Standard | Lines | Cycles a line | Cycles a frame | Frames a second |
| --- | --- | --- | --- | --- | --- |
| 6569 | PAL | 312 | 63 | 19,656 | about 50.12 |
| 6567R8 | NTSC | 263 | 65 | 17,095 | about 59.83 |
| 6567R56A | NTSC, older | 262 | 64 | 16,768 | about 60.99 |
| 8565 | PAL, as the 6569 | 312 | 63 | 19,656 | not given |
| 8562 | NTSC, as the 6567R8 | 263 | 65 | 17,095 | not given |

The lines, the cycles a line and the CPU's clock, 985.248 kHz on PAL and 1022.7 kHz on NTSC, are Bauer's. A frame is a
line's cycles times the lines, and the frames a second follow from the clock; those are worked out here. The handbook's
[ADR-1002](../../docs/decisions/1002-each-articles-front-matter-states-its-chips-video-standard-cycles-and-verification.md)
has the 8565 draw as the 6569 and the 8562 as the 6567R8, so their lines and cycles a line repeat those, and a frame's
cycles follow. No source read here gives the clock of a machine with an 8565 or an 8562, so their frames a second are
left out. Of these rows only the 6569's is run by the snippet; the others are not verified here. Lines are counted from
0, so the last line is 311, 262 and 261.

## What breaks when code timed for one runs on the other

- A loop that spends one line's cycles on each line drifts when it meets the other standard's lines. Between the 6569
  and the 6567R8 the lines differ by 2 cycles, so the loop's place on the line moves 2 cycles at every line, later on
  PAL for a loop timed for NTSC, and earlier on NTSC for a loop timed for PAL. The snippet shows the first of these;
  the second is the sources', not verified here.
- A raster line the other standard lacks never comes. A raster interrupt set for line 263 or later waits for a line
  that exists only on PAL, so on the NTSC VIC-II it never comes.
- Code that runs once a frame runs at the frame rate: about 50.12 times a second on the 6569 and about 59.83 on the
  6567R8, by the figures above.
- The KERNAL's clock doesn't follow the frame rate: it ticks every 1/60 second on PAL as on NTSC, by C64-Wiki's
  account, which is not verified here, so on PAL it ticks more often than a frame is drawn.

## Telling them apart at the start

Bit 7 of `$D011` is bit 8 of the raster line, so the line's low 8 bits are in `$D012` and a line from 256 on has the
bit set. The snippet waits for line 256, then reads `$D011` again and takes one of two ways out: bit 7 clear, which
means the line counter has wrapped to line 0 before line 264, so the VIC-II is an NTSC one, or the low byte of the line
at 8 or more, which is line 264 or later, which only PAL has:

```asm
d0      lda $d011
        bpl d0                  ; wait for line 256: bit 7 of $d011 is bit 8 of the line
d1      lda $d011
        bpl ntsc                ; back at line 0 before line 264: an NTSC VIC-II
        lda $d012
        cmp #8
        bcc d1                  ; lines 256 to 262 are on both; 263 is PAL's, but the test waits for 264
```

On the 6569 the snippet picks the 63-cycle loop, as the second band's frame shows. It doesn't tell the 6567R8 from the
6567R56A: both wrap to line 0 before line 264. Their last lines, 262 and 261, would tell them apart, and the snippet
doesn't test for them.

## What the frame shows

[pal-ntsc.test.frame](pal-ntsc.test.frame) holds the last whole frame that NCode C64 drew: its first line gives the
frame's width, height and first raster line, and each row after it is a raster line as runs of `<colour>*<pixels>`. Its
first line is `#ncode-c64-frame 384 284 16 104`. The 284 rows are lines 16 to 299, each 384 pixels, and 8 pixels make a
cycle, as Bauer gives it, so a line of 63 cycles is 504 pixels, of which the frame shows 384. Colour 0 is black and
colour 1 is white.

The rows of lines 16 to 59 are `0*384`, empty. The first band, a loop of 65 cycles on a PAL line of 63, starts on line
60, where the stripe is after 161 pixels, and on each line after it the stripe is 16 pixels, 2 cycles, further on. By
line 73 it has run to the edge of the frame, and lines 74 to 79 are black, the stripe being in the part of the line the
frame doesn't show. It comes back wrapped round the line, first its end alone on lines 80 to 82, then in full, after 9
pixels on line 83 and 16 more on each line to line 100. The rows of lines 101 to 109 are black.

The second band, from line 110 to line 149, is `0*129 1*48 0*207` on every line: the stripe stands still, because the
loop the start picked takes the 63 cycles of a PAL line. All the other lines are black.

## Running the snippet

`node tools/verify-snippets.mjs gotchas/pal-and-ntsc`, from the handbook's root, assembles the snippet, runs it on NCode
C64's 6569 and compares the last frame with the file above. It needs 64tass on `PATH` and the network, and CI runs it
on every pull request. NCode C64's runner accepts the 6569 alone, and
[NCodeGroup/c64#320](https://github.com/NCodeGroup/c64/issues/320) tracks its accepting each model. So the front
matter's `video` names NTSC, since the NTSC claims hold on NTSC, while `chips` names no NTSC revision, since the verify
tool runs every VIC-II revision `chips` names, and `verified` lists `sources` for the NTSC claims, which are not
verified here. Nothing here is claimed for the 8565, the 8562 or real hardware.

## Sources

Each fact above from Bauer or from West and Mäkelä was read on 2026-12-17 in the NCode C64 page beside that source,
which credits the source itself; each fact from C64-Wiki was read that day in the source itself. Each source's entry in
[the catalogue](../../sources/README.md) is linked first; the date on an entry's `Read:` line is the day the source
itself was read for the catalogue, not the day these facts were read.

- Christian Bauer, [The MOS 6567/6569 video controller (VIC-II) and its application in the
  Commodore 64](../../sources/bauer-vic-ii-article.md), revised edition of 2024-09-29,
  [VIC-Article.txt](https://www.cebix.net/VIC-Article.txt), through
  [clocks-and-video-standards.md](https://github.com/NCodeGroup/c64/blob/HEAD/docs/references/clocks-and-video-standards.md),
  [vic-ii-models.md](https://github.com/NCodeGroup/c64/blob/HEAD/docs/references/vic-ii-models.md) and
  [vic-ii-bauer.md](https://github.com/NCodeGroup/c64/blob/HEAD/docs/references/vic-ii-bauer.md).
- John West and Marko Mäkelä, [Documentation for the NMOS 65xx/85xx Instruction Set](../../sources/64doc.md) (64doc),
  1994-06-03, [64doc](https://ftp.funet.fi/pub/cbm/documents/chipdata/64doc), through
  [6510-cpu.md](https://github.com/NCodeGroup/c64/blob/HEAD/docs/references/6510-cpu.md).
- C64-Wiki, [Jiffy clock](../../sources/c64-wiki.md), [the page](https://www.c64-wiki.com/wiki/Jiffy_clock), under the
  GFDL.
