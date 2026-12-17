---
chips: [6510, 6526, 6569]
video: [PAL]
cycles: {}
verified: [ncode-c64]
---

# The KERNAL's interrupt

The KERNAL owns the CPU's interrupt: every IRQ goes through its code first, which hands it on through a vector in RAM,
and the routine that vector holds by default keeps the clock and scans the keyboard. A program that adds a raster
interrupt of its own, and forgets that CIA 1's timer raises IRQ too, sends both interrupts to one routine that runs the
KERNAL's for each, and the clock, which counts the interrupts, runs fast. The snippets beside this article,
[tick-on.asm](tick-on.asm) and [tick-off.asm](tick-off.asm), run on the 6569 with NCode C64's Open ROMs, not
Commodore's KERNAL, as
[ADR-1008](../../docs/decisions/1008-snippets-are-verified-on-ncode-c64-against-a-frame-or-a-cycle-count.md) says; so
what this article says of Commodore's KERNAL is the sources', not verified here, and only what the frames show is
verified.

## What the KERNAL's interrupt does

The CPU takes an IRQ through the vector at `$FFFE`, which points at `$FF48` in the KERNAL. That code pushes A, X and Y,
checks the B flag the CPU pushed, and jumps through `$0316` for a BRK or through `$0314` for an IRQ. By default `$0314`
holds `$EA31`, the routine that counts the clock, scans the keyboard and the STOP key, and blinks the cursor. It ends
at `$EA81`, which pulls Y, X and A and returns with RTI. Clearing bit 0 of `$DC0E` stops it. These are C64-Wiki's
account of Commodore's KERNAL, not verified here.

CIA 1 drives it: by C64-Wiki's account, which is not verified here, its timer raises IRQ every 1/60 second, not once a
frame. The routine counts the clock in `$A0` to `$A2`, and `$A2` is the low byte. IRQ is taken only while the I flag is
clear, and only between instructions, and while a latched bit of the VIC-II's `$D019` is enabled in `$D01A` the VIC-II
holds IRQ low too, so a raster interrupt and the timer's reach the CPU through the same vector.

## The trap: one routine for two interrupts

[tick-on.asm](tick-on.asm) adds a raster interrupt through `$0314` and leaves the tick on. It calls IOINIT and RESTOR,
reads the address in `$0314`, writes its own routine there, sets the raster interrupt for line 100 and enables it. It
doesn't switch CIA 1's interrupts off, so its timer keeps raising IRQ. Both interrupts come to the one routine, which
can't tell them apart: it acknowledges the VIC-II's interrupt and jumps to the KERNAL's routine, so the KERNAL's
routine runs for each of them, once a frame on the raster interrupt and again on each timer interrupt. The clock, which
should count one tick every 1/60 second, counts the raster interrupt's too.

## The fix: switch the tick off, then chain

[tick-off.asm](tick-off.asm) does this, in order:

1. `sei`, so no interrupt comes until the vector is whole.
2. IOINIT and RESTOR, `$FF84` and `$FF8A`, as a cartridge's start does.
3. Writes `$7F` to `$DC0D`, which clears each mask bit written as 1, so every interrupt of CIA 1 is off, and reads
   `$DC0D`, which clears an interrupt it already holds.
4. Reads the address in `$0314` and keeps it.
5. Writes its own routine's address to `$0314` and `$0315`, and sets and enables the raster interrupt.
6. `cli`.

```asm
start   sei                     ; no interrupt until the vector is set
        jsr $ff84               ; IOINIT: the I/O chips as the KERNAL sets them
        jsr $ff8a               ; RESTOR: the KERNAL's own vectors at $0314 and on
        lda #$7f
        sta $dc0d               ; CIA 1: no interrupts, so the KERNAL's own tick is off
        lda $dc0d               ; reading it clears an interrupt it holds
        lda $0314
        sta kernal              ; the KERNAL's routine, to chain to
        lda $0315
        sta kernal+1
        lda #<raster
        sta $0314               ; both bytes are written before an interrupt can use them
        lda #>raster
        sta $0315
```

The vector is written with interrupts disabled because it is two writes: an interrupt taken between them would find
half the old address and half the new, and jump to neither. The routine acknowledges the raster interrupt itself, by
writing 1 to `$D019`, since a latched bit holds IRQ low until it is cleared. It jumps through the address it read from
`$0314`, rather than a fixed one, so the snippet doesn't depend on where one KERNAL keeps its routine. The KERNAL's
routine then runs once a frame, on the raster interrupt, and ends the interrupt with its RTI.

The snippets call IOINIT and RESTOR since the verify tool starts a snippet with interrupts disabled and every VIC-II
register at 0, before the KERNAL has set its vectors; a program started from BASIC finds that done. Both are by the
Programmer's Reference Guide: IOINIT sets up every I/O device, and RESTOR puts back the default vectors of the KERNAL,
BASIC and the interrupts. That is Commodore's account, not verified here: the frames show the Open ROMs' routines
working as above.

## Switching the KERNAL out

With `$01` at `$35` the CPU sees RAM at `$E000` to `$FFFF`, so the IRQ vector at `$FFFE` is read from RAM, not from the
KERNAL, and the KERNAL's interrupt doesn't run at all. A program that does this disables interrupts, sets the vector in
RAM and enables interrupts only once it is set. The snippet in
[Stable raster interrupt](../../raster/stable-raster-interrupt/README.md) does so. The memory map is Giesel's, as the
[`$01` and the VIC-II's banks](../processor-port-and-banks/README.md) article gives it, not verified here.

## What the frames show

[tick-on.test.frame](tick-on.test.frame) and [tick-off.test.frame](tick-off.test.frame) each hold the last whole frame
that NCode C64 drew: the first line gives the frame's width, height and first raster line, and each row after it is a
raster line as runs of `<colour>*<pixels>`. The first line of both is `#ncode-c64-frame 384 284 16 104`. The 284 rows
are lines 16 to 299, each 384 pixels. The border shows `$A2`, the clock's low byte, so a row's colour is the clock's
value when the main loop wrote it, and the colour changes where the clock does, a few lines below line 100, since the
main loop writes the colour only once the interrupt returns.

In `tick-on.test.frame` the border is colour 8 down to line 103, colour 9 from line 104, and colour 10 (`a`) from line
112, after 337 pixels. The clock moved twice in one frame: once on the raster interrupt, set for line 100, and again on
CIA 1's timer, which doesn't keep to the frame. A trace of the run, which CI doesn't check, shows the same: the routine
counts the clock on the timer's interrupt on a different line in each frame, and on the raster interrupt's in all of
them.

In `tick-off.test.frame` it is colour 4 down to line 103 and colour 5 from line 104, after 17 pixels: the clock moved
once, on the raster interrupt.

## Running the snippets

`node tools/verify-snippets.mjs gotchas/kernal-interrupt`, from the handbook's root, assembles both snippets, runs them
on NCode C64's 6569 and compares each last frame with its file above. It needs 64tass on `PATH` and the network, and CI
runs it on every pull request. Nothing here is claimed for NTSC, the 8565, the 8562 or real hardware, and nothing for
Commodore's own KERNAL.

## Sources

Each fact above from Bauer, Giesel, West and Mäkelä or the CIA datasheet was read on 2026-12-17 in the NCode C64 page
beside that source, which credits the source itself; each fact from C64-Wiki or the Programmer's Reference Guide was
read that day in the source itself. Each source's entry in [the catalogue](../../sources/README.md) is linked first;
the date on an entry's `Read:` line is the day the source itself was read for the catalogue, not the day these facts
were read.

- C64-Wiki, [Interrupt](../../sources/c64-wiki.md), [the page](https://www.c64-wiki.com/wiki/Interrupt),
  [Zeropage](https://www.c64-wiki.com/wiki/Zeropage) and [Jiffy clock](https://www.c64-wiki.com/wiki/Jiffy_clock),
  under the GFDL.
- Commodore Business Machines, [Commodore 64 Programmer's Reference
  Guide](../../sources/c64-programmers-reference-guide.md), 1982, the hypertext edition's pages for
  [IOINIT](https://www.devili.iki.fi/Computers/Commodore/C64/Programmers_Reference/Chapter_5/page_285.html) and
  [RESTOR](https://www.devili.iki.fi/Computers/Commodore/C64/Programmers_Reference/Chapter_5/page_293.html).
- Christian Bauer, [The MOS 6567/6569 video controller (VIC-II) and its application in the
  Commodore 64](../../sources/bauer-vic-ii-article.md), revised edition of 2024-09-29,
  [VIC-Article.txt](https://www.cebix.net/VIC-Article.txt), through
  [vic-ii-bauer.md](https://github.com/NCodeGroup/c64/blob/HEAD/docs/references/vic-ii-bauer.md).
- John West and Marko Mäkelä, [Documentation for the NMOS 65xx/85xx Instruction Set](../../sources/64doc.md) (64doc),
  1994-06-03, [64doc](https://ftp.funet.fi/pub/cbm/documents/chipdata/64doc), through
  [6510-interrupt-timing.md](https://github.com/NCodeGroup/c64/blob/HEAD/docs/references/6510-interrupt-timing.md).
- Thomas Giesel, [The C64 PLA Dissected](../../sources/pla-dissected.md), revision 1.1, 2012-12-24,
  [the PDF](https://mirrors.nic.funet.fi/pub/cbm/documents/chipdata/c64_pla_dissected_r1.1_a4ds.pdf), through
  [c64-memory-map.md](https://github.com/NCodeGroup/c64/blob/HEAD/docs/references/c64-memory-map.md).
- MOS 6526 Complex Interface Adapter (CIA) datasheet, [the catalogue entry](../../sources/mos-6526-cia-datasheet.md),
  recreated PDF, [mos_6526_cia_recreated.pdf](https://6502.org/documents/datasheets/mos/mos_6526_cia_recreated.pdf),
  through [cia-6526.md](https://github.com/NCodeGroup/c64/blob/HEAD/docs/references/cia-6526.md).
