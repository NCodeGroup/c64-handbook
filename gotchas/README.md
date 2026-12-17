# Gotchas

The pitfalls that catch a programmer new to the machine.

- [Bad lines](badlines/README.md): the lines on which the VIC-II takes 40 to 43 cycles from the CPU, and how a timed loop allows for them.
- [PAL and NTSC timing](pal-and-ntsc/README.md): the lines and cycles of each VIC-II, what breaks when code timed for one runs on the other, and how to tell them apart at the start.
- [$01 and the VIC-II's banks](processor-port-and-banks/README.md): what the processor port maps in and out, which 16 KB bank the VIC-II sees, and where it sees the character ROM instead of RAM.
- [The KERNAL's interrupt](kernal-interrupt/README.md): what it does on each tick, and how a program switches its tick off and chains to it from a raster interrupt.

The Markdown text in this folder is under CC BY 4.0, and every snippet, test and fenced code block under MIT ([ADR-1003](../docs/decisions/1003-code-is-mit-and-text-is-cc-by-4-0.md)).
