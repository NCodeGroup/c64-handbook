---
chips: [6510, 6526, 6569]
video: [PAL]
cycles:
  raster-line-pal: 63
  interrupt-sequence: 7
  main-loop: 5
  nop: 2
  branch-not-taken: 2
  branch-taken: 3
  first-interrupt-spread: 4
  setup: 62
verified: [ncode-c64]
---

# A stable raster interrupt

A stable raster interrupt gives code that starts on the same cycle of a chosen raster line, whatever instruction the
interrupt came in. It holds for the 6569, the PAL VIC-II, as NCode C64 runs it. The snippet beside this article,
[stable-raster.asm](stable-raster.asm), draws five colour splits a frame: each starts from a raster interrupt that lands
on a different cycle, and each colour is written on the same cycle of its line all the same.

## Why a raster interrupt jitters

The 6569 draws 312 lines of 63 cycles. It compares the raster counter with the line that `$D012` and bit 7 of `$D011`
set in cycle 1 of every line, and when they match, and `$D01A` enables it, it holds the IRQ line low. The CPU doesn't
stop for that at once: it finishes the instruction it is in, and then runs the interrupt sequence of 7 cycles, which
pushes the return address and the status and fetches the handler's address from `$FFFE` and `$FFFF`. So the handler
starts later or earlier, by as much as the interrupted instruction had left.

The snippet's main loop is a `jmp (vector)`, which takes 5 cycles, so a raster interrupt finds it at any of its five
cycles. To show it, each split's first interrupt writes white to the border colour as soon as it starts, and the frame
keeps where: the five white edges are in five places, each 8 pixels, one cycle, from the next.

## How the snippet removes the jitter

The setup sets the processor port so that the RAM under the KERNAL is visible with the I/O at `$D000`, turns off the
interrupts of both CIAs and clears what they hold, writes the address of the first handler to the IRQ vector at
`$FFFE`, sets the compare line of the first split, enables the VIC-II's raster interrupt, acknowledges one already
latched and clears the I flag with `cli`.

The first interrupt, on the split's line, writes white, points the vector at the second handler, sets the compare to
the next line, acknowledges the raster interrupt and clears the I flag again with `cli`, which the interrupt had set.
Then it runs a row of `nop`, each 2 cycles. The second interrupt comes during them, and the CPU finishes the NOP it is
in, so the second interrupt starts on one of two cycles, whichever the first started on.

The second handler drops the 3 bytes its interrupt pushed, waits for the end of the line and reads `$D012` twice:

```asm
        lda $d012               ; on the line, whichever cycle the second interrupt started on
        cmp $d012               ; still on it when that cycle was the earlier one, on the next line when the later
        beq stable              ; 3 cycles when taken, 2 when not, so both reach stable on the same cycle
```

Each read falls in the last cycle of its instruction. After the earlier start the two reads give the same line, and
`beq` is taken, in 3 cycles; after the later start the second read finds the next line, and `beq` isn't taken, in 2
cycles. Both ways reach `stable` on the same cycle, and the split's colour is written there. The handler then sets the
compare line and the vector for the next split and leaves with `rti`, through what the first interrupt pushed, back to
the main loop.

## What the frame shows

[stable-raster.test.frame](stable-raster.test.frame) holds the last whole frame that NCode C64 drew: its first line
gives the frame's width, height and first raster line, and each row after it is a raster line as runs of
`<colour>*<pixels>`, so `4*73 1*311` is 73 pixels of colour 4 and then 311 of colour 1, white.

The rows of the five split lines, 40, 90, 141, 193 and 246, turn white after 73, 49, 65, 81 and 57 pixels: five places
8 pixels apart, 32 pixels from the first to the last, so the first interrupts started on five cycles, the first and the
last 4 apart. The row of the next line is white whole. The rows two lines below each split turn to its colour, 2, 5, 6,
7 and 4, after 17 pixels, all five: the colours were written on one cycle.

The screen is blanked, so the frame has no bad line. A bad line can occur only when the DEN bit, bit 4 of `$D011`, was
set in some cycle of line `$30`, and it stops the CPU for part of its line. This snippet doesn't handle that.

## What it costs

Each split holds the CPU from its first interrupt, on its line, past its colour write two lines below, to its `rti` at
the start of the line after that: nearly three raster lines of CPU time. The snippet owns the RAM under the KERNAL and
the vector at `$FFFE`, so no ROM's interrupt handler runs, and the 20 NOPs of its first handler take 20 bytes.
Its setup, from `sei` to the first `jmp (vector)`, takes 62 cycles, which
[stable-raster.test.json](stable-raster.test.json) checks.

## Running the snippet

`node tools/verify-snippets.mjs raster/stable-raster-interrupt`, from the handbook's root, assembles the snippet, runs
it on NCode C64's 6569 and compares the last frame and the setup's cycles with the two files above. It needs 64tass on
`PATH` and the network, and CI runs it on every pull request. Nothing here is claimed for NTSC, the 8565 or real
hardware.

## Sources

Each fact above was read on 2026-12-16 in the NCode C64 page named beside its source, which credits the source itself.
Each source's entry in [the catalogue](../../sources/README.md) is linked first; the date on an entry's `Read:` line is
the day the source itself was read for the catalogue, not the day these facts were read.

- Christian Bauer, [The MOS 6567/6569 video controller (VIC-II) and its application in the
  Commodore 64](../../sources/bauer-vic-ii-article.md), revised edition of 2024-09-29,
  [VIC-Article.txt](https://www.cebix.net/VIC-Article.txt), through
  [vic-ii-bauer.md](https://github.com/NCodeGroup/c64/blob/HEAD/docs/references/vic-ii-bauer.md).
- John West and Marko Mäkelä, [Documentation for the NMOS 65xx/85xx Instruction Set](../../sources/64doc.md) (64doc),
  1994-06-03, [64doc](https://ftp.funet.fi/pub/cbm/documents/chipdata/64doc), through
  [6510-cpu.md](https://github.com/NCodeGroup/c64/blob/HEAD/docs/references/6510-cpu.md),
  [6510-interrupt-timing.md](https://github.com/NCodeGroup/c64/blob/HEAD/docs/references/6510-interrupt-timing.md) and
  [6510-processor-port.md](https://github.com/NCodeGroup/c64/blob/HEAD/docs/references/6510-processor-port.md).
- Thomas Giesel, [The C64 PLA Dissected](../../sources/pla-dissected.md), revision 1.1, 2012-12-24,
  [c64_pla_dissected_r1.1_a4ds.pdf](https://mirrors.nic.funet.fi/pub/cbm/documents/chipdata/c64_pla_dissected_r1.1_a4ds.pdf),
  through [c64-memory-map.md](https://github.com/NCodeGroup/c64/blob/HEAD/docs/references/c64-memory-map.md).
- [MOS 6526 Complex Interface Adapter (CIA) datasheet](../../sources/mos-6526-cia-datasheet.md), recreated PDF,
  [mos_6526_cia_recreated.pdf](https://6502.org/documents/datasheets/mos/mos_6526_cia_recreated.pdf), through
  [cia-6526.md](https://github.com/NCodeGroup/c64/blob/HEAD/docs/references/cia-6526.md).
