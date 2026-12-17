---
chips: [6510, 6526, 6569]
video: [PAL]
cycles: {}
verified: [ncode-c64]
---

# $01 and the VIC-II's banks

The CPU and the VIC-II don't see the same memory. The CPU sees what `$01` maps in, ROM, RAM or the I/O registers, at
`$A000`, `$D000` and `$E000`; the VIC-II sees one 16 KB bank of memory, chosen by CIA 2, and in two of the banks it sees
the character ROM instead of RAM. All this holds for the 6569 on PAL as NCode C64 runs it. The snippet beside this
article, [banks.asm](banks.asm), shows three traps and their fixes: a write to an I/O register that goes to RAM, a
sprite that reads the character ROM in one bank and RAM in another, and a read of the RAM under an I/O register.

## What $01 maps in and out

`$00` is the processor port's data direction: a 1 makes a line an output. `$01` is its data. Bits 0 to 2 of `$01` are
LORAM, HIRAM and CHAREN, and an input line reads 1. The usual values are `$2F` for `$00` and `$37` for `$01`. With no
cartridge in the machine, these values of `$01` give the CPU, by Giesel's account:

| `$01` | `$A000` to `$BFFF` | `$D000` to `$DFFF` | `$E000` to `$FFFF` |
| --- | --- | --- | --- |
| `$37` | BASIC | I/O | KERNAL |
| `$36` | RAM | I/O | KERNAL |
| `$35` | RAM | I/O | RAM |
| `$34` | RAM | RAM | RAM |
| `$33` | BASIC | character ROM, for reads | KERNAL |

A write to a ROM's area goes to the RAM under it, so a program can write under a ROM and read it back once the ROM is
switched out. The RAM under the I/O registers is reached the same way, once they are switched out, and that is the
first trap: with `$01` at `$34` the CPU sees RAM at `$D000`, so a write to `$D020` goes to RAM and the border colour
doesn't change. The snippet sets `$01` to `$34` on
line 60 and writes yellow to `$D020`: the border stays black. Much later, on line 230, it switches `$01` to `$34`
again, reads the yellow still in the RAM under `$D020`, switches the I/O back and writes it to the register, and the
border turns yellow. The fix is to keep `$01` at `$35` or `$37` while a program writes to the chip registers. The table
is the source's, not verified here, except for the `$D000` column of the `$34` and `$35` rows, which the frame shows at
work.

## Which bank the VIC-II sees

The VIC-II sees a 16 KB bank of memory, and which one is chosen by the inverted bits 0 and 1 of CIA 2's port A, at
`$DD00`, so that the bank is the opposite of what the bits read. The two lines must be outputs, which bits 0 and 1 of
`$DD02`, CIA 2's data direction for that port, set; the snippet writes `$03` there.

| Bits 0 and 1 of `$DD00` | Bank | Starts at |
| --- | --- | --- |
| `%11` | 0 | `$0000` |
| `%10` | 1 | `$4000` |
| `%01` | 2 | `$8000` |
| `%00` | 3 | `$C000` |

Everything the VIC-II is told about an address counts from the bank's start: bits 7 to 4 of `$D018` place the video
matrix in 1 KB steps, and a sprite's pointer is at the matrix plus `$3F8` plus the sprite's number, and gives the
sprite's data at the pointer times 64. So `$D018` set to `$10` puts the matrix at `$0400` of the bank, and the pointers
at `$07F8`, in bank 0 and in bank 1 alike, at `$07F8` and `$47F8` of the CPU's memory. These are the sources', and the
snippet's two banks show them at work.

## Where the VIC-II sees the character ROM

In banks 0 and 2 the VIC-II sees the character ROM at `$1000` to `$1FFF` of the bank, whatever `$01` holds, instead of
the RAM there. So graphics for the VIC-II, such as sprite data, can't go at `$1000` to `$1FFF` of those banks: the
VIC-II reads the character ROM there, and the RAM under it is never read. They go elsewhere in the bank, or in bank 1
or 3, where it sees RAM everywhere.

The snippet shows this with two sprites on top of each other under the closed border. Sprite 1 is solid, and sprite 0
reads block 64, whose RAM holds only zeros. In bank 0 block 64 is `$1000`, so sprite 0 reads the character ROM and the
sprites collide; in bank 1 block 64 is the RAM at `$5000`, so they don't. The frame doesn't hold a glyph of the
character ROM; the collision bits in `$D01E` tell what the VIC-II read, and a read of `$D01E` clears them. Switching
the bank is two writes to `$DD00`:

```asm
frame   lda #%00000011
        sta $dd00               ; bank 0, $0000 to $3fff: the bits are inverted

        lda #%00000010
        sta $dd00               ; bank 1, $4000 to $7fff
```

## What the frame shows

[banks.test.frame](banks.test.frame) holds the last whole frame that NCode C64 drew: its first line gives the frame's
width, height and first raster line, and each row after it is a raster line as runs of `<colour>*<pixels>`. Its first
line is `#ncode-c64-frame 384 284 16 104`. The 284 rows are lines 16 to 299, each 384 pixels, and 8 pixels make a cycle,
as Bauer gives it. Colour 0 is black, 2 red, 5 green and 7 yellow.

The frame has four bands. Up to line 129 it is black, line 60 included: the write of yellow to the RAM under `$D020`
didn't change the border. From line 130, after 49 pixels, it is red, since the sprites collided in bank 0, where the
VIC-II read the character ROM. From line 190, after 65 pixels, it is green, since they didn't collide in bank 1, where
it read RAM. From line 230, after 105 pixels, to line 299 it is yellow, the value the RAM under `$D020` held. The
sprites themselves are not in the frame, because they lie under the closed border, which is the point: the collisions
show what the VIC-II read, and the colours report them.

## Running the snippet

`node tools/verify-snippets.mjs gotchas/processor-port-and-banks`, from the handbook's root, assembles the snippet, runs
it on NCode C64's 6569 and compares the last frame with the file above. It needs 64tass on `PATH` and the network, and
CI runs it on every pull request. Nothing here is claimed for NTSC, the 8565, the 8562 or real hardware.

## Sources

Each fact above was read on 2026-12-17 in the NCode C64 page beside its source, which credits the source itself. Each
source's entry in [the catalogue](../../sources/README.md) is linked first; the date on an entry's `Read:` line is the
day the source itself was read for the catalogue, not the day these facts were read.

- John West and Marko Mäkelä, [Documentation for the NMOS 65xx/85xx Instruction Set](../../sources/64doc.md) (64doc),
  1994-06-03, [64doc](https://ftp.funet.fi/pub/cbm/documents/chipdata/64doc), through
  [6510-processor-port.md](https://github.com/NCodeGroup/c64/blob/HEAD/docs/references/6510-processor-port.md).
- Thomas Giesel, [The C64 PLA Dissected](../../sources/pla-dissected.md), revision 1.1, 2012-12-24,
  [the PDF](https://mirrors.nic.funet.fi/pub/cbm/documents/chipdata/c64_pla_dissected_r1.1_a4ds.pdf), through
  [c64-memory-map.md](https://github.com/NCodeGroup/c64/blob/HEAD/docs/references/c64-memory-map.md).
- Christian Bauer, [The MOS 6567/6569 video controller (VIC-II) and its application in the
  Commodore 64](../../sources/bauer-vic-ii-article.md), revised edition of 2024-09-29,
  [VIC-Article.txt](https://www.cebix.net/VIC-Article.txt), through
  [vic-ii-bauer.md](https://github.com/NCodeGroup/c64/blob/HEAD/docs/references/vic-ii-bauer.md).
- MOS 6526 Complex Interface Adapter (CIA) datasheet, [the catalogue entry](../../sources/mos-6526-cia-datasheet.md),
  recreated PDF, [mos_6526_cia_recreated.pdf](https://6502.org/documents/datasheets/mos/mos_6526_cia_recreated.pdf),
  through [cia-6526.md](https://github.com/NCodeGroup/c64/blob/HEAD/docs/references/cia-6526.md).
