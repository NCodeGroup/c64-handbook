# 1000. The handbook is written for programmers who know 6502 assembly

- **Status:** Accepted
- **Date:** 2026-12-16
- **Deciders:** Marcin Polewski

## Context

C64 Handbook holds guides, techniques, gotchas, tools and teardowns of demos for programming the Commodore 64, for
games, demos, applications, music and sound, graphics, sprites, I/O and speed
([#3](https://github.com/NCodeGroup/c64-handbook/issues/3)).

What is particular to the C64 is its chips, the VIC-II, the SID, the CIAs and the 6510's processor port: their
registers, their timing to the cycle and their quirks. The 6502's instruction set and programming itself are taught by
many tutorials already.

The handbook is also packaged as Claude Code skills, so coding agents working on a C64 program in another repository
read its articles too ([#11](https://github.com/NCodeGroup/c64-handbook/issues/11)).

## Decision

The handbook is written for programmers who write, or want to write, software for the Commodore 64: games, demos,
applications, and music and sound.

- It expects its reader to know how to program in some language; the 6502's registers, instructions and addressing
  modes, well enough to read and write a short routine; hexadecimal and binary; and how to run an assembler and an
  emulator.
- It expects no knowledge of the C64 itself: its memory map, its chips, their registers and their timing are what it
  teaches.
- It doesn't teach programming, BASIC V2 or 6502 assembly from the start; where a reader needs them, an article links
  a source from the handbook's catalogue of sources, planned in
  [#5](https://github.com/NCodeGroup/c64-handbook/issues/5).
- It is written for coding agents too: an article states each claim plainly, with the chips, video standard and cycle
  counts it holds for, so a claim can be applied without reading the rest of the handbook.
- Its code is 6502 assembly in the syntax of 64tass, the assembler every snippet is verified with
  ([#3](https://github.com/NCodeGroup/c64-handbook/issues/3)).

## Options considered

- Readers new to programming. Rejected: every article would first teach programming, which courses already do well.
- Readers who know the C64 well, in terse notes. Rejected: a reader new to the machine needs the reason behind a
  technique and its gotchas, and an agent needs them to apply the technique correctly.
- BASIC V2 programmers. Rejected as the audience: raster timing, sprite multiplexing and the handbook's other
  techniques need assembly; BASIC appears where it meets them, such as the KERNAL's interrupt.
- Programmers who know 6502 assembly, and the coding agents they work with (chosen).

## Consequences

- An article explains each C64 address, register and timing it uses, and explains no 6502 instruction.
- A reader new to 6502 assembly starts from a source in the catalogue, not from the handbook.
- A skill can point an agent at one article, since each article stands on its own.

## References

- [#3](https://github.com/NCodeGroup/c64-handbook/issues/3), the story that records the handbook's design
- [#5](https://github.com/NCodeGroup/c64-handbook/issues/5), the catalogue of sources
- [#11](https://github.com/NCodeGroup/c64-handbook/issues/11), the handbook packaged as skills
- [the 64tass reference manual](https://tass64.sourceforge.net/)
