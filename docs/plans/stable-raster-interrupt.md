# Plan: Write the stable raster interrupt, the first technique

> This file is the plan as it was handed off for execution, each step marked `[ ]`
> ([ADR-1007](../decisions/1007-each-story-adds-one-article-with-its-snippets-and-tests.md)). Steps 7 to 10 of the plan
> as it ran, which review added, corrected some of its text: the snippet's comment on the processor port's data
> direction, and with it the SHA-256 that step 1's Done-when checks; the CPU time a split costs, the number of NOPs, the
> article's figure for a bad line and its wording of how far apart the first interrupts start; the 6526 datasheet's
> address; and the Sources decision and the Out of scope line on `sources/`, where the plan adds three entries. A plan
> that copies this one takes those facts from [the article](../../raster/stable-raster-interrupt/README.md), its
> [snippet](../../raster/stable-raster-interrupt/stable-raster.asm) and [the catalogue](../../sources/README.md).

Issue: [#6](https://github.com/NCodeGroup/c64-handbook/issues/6)

## Goal
C64 Handbook gets its first technique article, `raster/stable-raster-interrupt/`: why a raster interrupt's code starts
on a different cycle each time, and how a second interrupt and a compare of the raster line make it start on the same
cycle, beside a snippet written for the handbook that CI runs on NCode C64's 6569. The snippet's last frame shows five
splits whose interrupts land on five different cycles, each coloured on one and the same cycle, so the verify tool
checks the technique itself. The plan is kept as the handbook's example plan in `docs/plans/`, which the design links.

## Context for the executor
- Prelude: `./.template/Use-Node.ps1`
- Build: none
- Test: `node --test tools/`
- Repositories: the issue's Repositories callout also names `NCodeGroup/planning`, which holds its epic; no step reads
  or changes it, and no file of this plan names or quotes it.
- Conventions: Markdown is wrapped at 120 columns, as in `docs/decisions/1008-snippets-are-verified-on-ncode-c64-against-a-frame-or-a-cycle-count.md`, except the one-line entries a step gives on one line; every
  text is written in the handbook's own words and quotes no source beyond a title or a name (ADR-1004); a link into
  NCode C64's references is `https://github.com/NCodeGroup/c64/blob/HEAD/docs/references/<page>.md` (ADR-1006); a
  snippet starts with the two header lines ADR-1003 gives; files end in LF line endings, as `.gitattributes` and
  `.editorconfig` say.
- Gotchas: 64tass is not installed on this machine, and nothing installs it: each Done-when that runs
  `tools/verify-snippets.mjs` gives it, with `--assembler`, a stand-in written to a temporary folder that writes the
  bytes the plan assembled from the snippet's text, and checks first that `stable-raster.asm` is that text, by its
  SHA-256. NCode C64 itself is real: the tool fetches the commit `tools/ncode-c64` pins into
  `~/.cache/verify-snippets-ncode-c64/` with git, over the network, on its first run, a few seconds, and reuses it
  after; a run then takes about a second. CI's `Verify snippets` job assembles the snippet with 64tass
  `1.60.3243-1build1` on `ubuntu-26.04` and proves the bytes.
- Gotchas: `node tools/check-c64-links.mjs` clones `NCodeGroup/c64` shallowly into a temporary folder, over the network,
  in about a second.
- Gotchas: a fenced block in a step is indented under its bullet; the file gets its text without that indentation.
- Gotchas: A script or command never passes a relative path to a .NET method, such as `[IO.File]::ReadAllText`,
  `[IO.File]::WriteAllText` or `[IO.Directory]::GetFiles`: .NET resolves it against the process's folder, which
  `Set-Location` doesn't move and which in a Copilot session is the main checkout, not the plan's worktree. Use
  `Get-Content -LiteralPath`, `Set-Content -LiteralPath` or `Get-ChildItem`, or make the path absolute first with
  `Join-Path (Get-Location) <path>`.

## Decisions
- Kind: docs. The issue is a `Story` with no label, and its main change is an article; its snippet and tests are the
  article's evidence, written in the first step as ADR-1007 orders.
- Protected paths: authorized in the request, "yes, i authorize edits to protected paths". No step needs one: every
  file this plan writes is under `raster/`, `docs/` or `changelog.d/`, and none is a protected name.
- The technique is the double raster interrupt: a first interrupt sets a second one for the next line and waits in a
  run of NOPs, so the second lands on one of two cycles, and a compare of `$d012` at that line's end takes up the last
  cycle. Each part rests on a fact of NCode C64's references (the facts below). Rejected: measuring the delay with a
  CIA timer, which adds a chip and its timing for the same result, and syncing on bad lines or sprites, which need the
  display or sprites on, while the verify tool's start blanks the screen.
- The verify tool compares the last whole frame and one cycle count, so the snippet shows the technique inside one
  frame: five splits a frame, on lines 40, 90, 141, 193 and 246, 50 to 53 lines apart, and a main loop of
  `jmp (vector)`, 5 cycles, so each split's first interrupt lands at another point of the loop. Each first interrupt
  writes colour 1 as it starts, and each split's colour is written after the compare. The planning run (Facts) shows
  the five white edges on five cycles and the five coloured edges on one, and the committed frame checks both.
- The article claims no cycle count but those its front matter lists: 63, 7, 5, 2, 2 and 3 from NCode C64's references,
  4 that the frame checks (the white edges' spread) and 62 that `stable-raster.test.json` checks (the setup). It claims
  nothing about NTSC, the 8565, bad lines or real hardware: the issue leaves the 8565 out while the runner accepts the
  6569 alone, and bad lines are [#8](https://github.com/NCodeGroup/c64-handbook/issues/8)'s.
- `chips` is `[6510, 6526, 6569]`: the claims depend on the 6510's timing, the 6569's raster interrupt and the 6526's
  interrupt mask, which the setup writes. `video` is `[PAL]`.
- The snippet banks the KERNAL out (`$00 = $2F`, `$01 = $35`) and sets the IRQ vector at `$FFFE` itself, so it depends
  on no ROM's interrupt handler: a fact about Commodore's KERNAL would need a source ADR-1004 allows.
- Local checks use a stand-in for 64tass (Gotchas), since 64tass isn't installed here and isn't installed without the
  owner's word; the stand-in writes the PRG the planner assembled from the exact text step 1 gives, checked by its
  SHA-256, and runs it on the real pinned NCode C64. Real assembly is proved by CI's `Verify snippets` job.
- The expected frame is written by a command from its 284 rows' runs, not copied row by row; its rows are the planning
  run's, below.
- Acceptance's "changing its committed expectation makes CI fail" is checked in step 1 on a copy with a changed
  `stable-raster.test.json`; the issue's other acceptance items are the steps' checks and CI.
- Sources: `sources/`, the catalogue ADR-1004 asks each source to be an entry of, doesn't exist on the default branch:
  [#5](https://github.com/NCodeGroup/c64-handbook/issues/5) sets its shape and is planned at the same time. The
  article's `## Sources` links each source itself and the NCode C64 page it was read through (ADR-1006), and this plan
  writes nothing under `sources/`.
- The example plan, `docs/plans/stable-raster-interrupt.md`, is a copy of this `PLAN.md` with each step's mark set back
  to `[ ]` (ADR-1007), made before the design links it, and listed in `docs/README.md`, whose rules give every document
  a line. This plan holds no relative Markdown link, so the copy's links still resolve.
- `docs/designs/handbook.md` links the example plan and names the handbook's first article in its Context:
  [#5](https://github.com/NCodeGroup/c64-handbook/issues/5) may edit the same file, so a merge of the default branch may
  be needed before landing.
- No `Release:` line: `AGENTS.md`'s Landing section says `release: none`. The changelog entry goes in
  `changelog.d/20261217-issue-6.md`, under `### Added`, since the project is pre-release.

## Facts
### Planning run of the snippet
- Run on 2026-12-16 with `tools/trace.mjs` of NCode C64 at `bb93a79b52845b3e01a127732f8e150620af2a65`, the commit
  `tools/ncode-c64` pins, from the start state `tools/verify-snippets.mjs` writes, model `6569`, 100,000 cycles; the
  PRG was assembled by hand from step 1's text, with zero-page addressing for `$00` and `$01`, as 64tass picks it.
- Setup: 62 cycles from the first instruction, `sei`, to the first `jmp (vector)`, which then runs twice in a row.
- In the last whole frame, the rows of lines 40, 90, 141, 193 and 246 turn colour 1 after 73, 49, 65, 81 and 57 pixels:
  five places 8 pixels apart, 32 pixels from first to last, so the first interrupts start on five cycles, 4 apart.
- The rows of lines 41, 91, 142, 194 and 247 are colour 1 whole; the rows of lines 42, 92, 143, 195 and 248 turn colour
  2, 5, 6, 7 and 4 after 17 pixels, all five.
- The trace (not checked by CI, for the reviewer): in all 25 splits of the run's five frames the split's colour is
  written in cycle 15 of the line two below the split's line; the second interrupt's first instruction is fetched in
  cycle 10 or 11 of the next line; the `cmp $d012` read falls in cycle 63 of that line after a start in cycle 10, and
  in cycle 1 of the line after it after a start in cycle 11. Frames 2 to 5 are equal; frame 1 differs only in where
  the first interrupts land.
- The frame file's rows, from its first line `#ncode-c64-frame 384 284 16 104`: lines 16 to 39 `4*384`; 40
  `4*73 1*311`; 41 `1*384`; 42 `1*17 2*367`; 43 to 89 `2*384`; 90 `2*49 1*335`; 91 `1*384`; 92 `1*17 5*367`; 93 to 140
  `5*384`; 141 `5*65 1*319`; 142 `1*384`; 143 `1*17 6*367`; 144 to 192 `6*384`; 193 `6*81 1*303`; 194 `1*384`; 195
  `1*17 7*367`; 196 to 245 `7*384`; 246 `7*57 1*327`; 247 `1*384`; 248 `1*17 4*367`; 249 to 299 `4*384`.

### raster/stable-raster-interrupt/README.md
Each fact below was read on 2026-12-16 in the NCode C64 reference page it names, at
`https://github.com/NCodeGroup/c64/blob/HEAD/docs/references/<page>`, and is credited to that page's own source.
- Source B: Christian Bauer, "The MOS 6567/6569 video controller (VIC-II) and its application in the Commodore 64",
  revised edition of 2024-09-29, `https://www.cebix.net/VIC-Article.txt`, no licence stated; page `vic-ii-bauer.md`.
- Source D: John West and Marko Mäkelä, "Documentation for the NMOS 65xx/85xx Instruction Set" (64doc), 1994-06-03,
  `https://ftp.funet.fi/pub/cbm/documents/chipdata/64doc`; pages `6510-cpu.md`, `6510-interrupt-timing.md` and
  `6510-processor-port.md`.
- Source P: Thomas Giesel, "The C64 PLA Dissected", revision 1.1, 2012-12-24,
  `https://mirrors.nic.funet.fi/pub/cbm/documents/chipdata/c64_pla_dissected_r1.1_a4ds.pdf`, CC BY-SA 3.0 (facts only
  are taken); page `c64-memory-map.md`.
- Source C: MOS 6526 Complex Interface Adapter (CIA) datasheet, recreated PDF,
  `http://archive.6502.org/datasheets/mos_6526_cia_recreated.pdf`; page `cia-6526.md`.
- B: the 6569, the PAL VIC-II, draws 312 lines of 63 cycles; a line starts with its cycle 1.
- B: the raster counter is incremented at the start of each line (line 0 one cycle later); reading `$D012` returns its
  low 8 bits, and bit 7 of `$D011` is its bit 8.
- B: writing `$D012`, with bit 7 of `$D011`, sets the line the raster interrupt compares with; the compare is made in
  cycle 1 of every line (cycle 2 of line 0), and the interrupt occurs at most once a line.
- B: `$D019` latches the VIC-II's interrupts and writing 1 to a bit clears it; `$D01A` enables them, bit 0 the raster
  interrupt; while a latched bit is enabled, the VIC-II holds the IRQ line low. `$D020` is the border colour.
- B: 8 pixels make one cycle.
- B: a bad line can occur only if the DEN bit, bit 4 of `$D011`, was set in some cycle of line `$30`; a bad line stops
  the CPU for 40 to 43 cycles.
- D: an IRQ takes 7 cycles: it pushes the return address, high byte first, and the status, then fetches the handler's
  address from `$FFFE` and `$FFFF`; it is taken only while the I flag is clear, and sets it. RTI pulls them back.
- D: the CPU finishes the instruction it is in before the interrupt sequence; an interrupt must arrive before that
  instruction's last cycle to be taken after it.
- D: `NOP` takes 2 cycles; a branch takes 2 not taken, 3 taken within its page, 4 taken across a page; `JMP (a)` takes
  5; an absolute read, such as `LDA $D012` or `CMP $D012`, reads its address in its fourth and last cycle.
- D: `$00` is the data direction of the 6510's port and `$01` its data; a reset makes every line an input, which reads
  as 1; `$2F` makes the memory lines outputs.
- P: with `$01 = $35` (LORAM 1, HIRAM 0, CHAREN 1) and no cartridge, the CPU sees RAM everywhere but the I/O at `$D000`
  to `$DFFF`, so `$FFFE` and `$FFFF` are RAM.
- C: writing an interrupt control register, `$DC0D` or `$DD0D`, with bit 7 clear clears each mask bit written as 1, so
  `$7F` turns off all five sources; reading it clears it and lets its line go. CIA 1 drives the IRQ line, CIA 2 NMI.
- The verify tool (ADR-1008): it starts each snippet from a reset with interrupts disabled and every VIC-II register at
  0, so DEN is clear and the whole frame shows the border colour; the run lasts 100,000 cycles; `<name>.test.frame`
  holds the last whole frame, whose first line gives its width, height and first raster line, then one row per line
  as runs `<colour>*<pixels>`; `<name>.test.json` holds the cycles from the first instruction to the first that runs
  twice in a row. `node tools/verify-snippets.mjs raster/stable-raster-interrupt` runs it; it needs 64tass on `PATH`
  and the network.
- The snippet (step 1): five splits on lines 40, 90, 141, 193 and 246, 50 to 53 lines apart, so each first interrupt
  finds the 5-cycle main loop at another of its cycles; colour 1 at each first interrupt's start; the splits' colours
  2, 5, 6, 7 and 4 two lines below; the two reads of `$D012` are 4 cycles apart, each in its instruction's last cycle.
- The planning run, above: 62 setup cycles; white edges after 73, 49, 65, 81 and 57 pixels; colour edges after 17.
- Cost: each split holds the CPU from its first interrupt, on its line, to its colour write two lines below, most of
  two lines; the snippet owns the RAM under the KERNAL and the vector at `$FFFE`, and its 20 NOPs take 20 bytes.

## Out of scope
- `tools/`, `.github/`, the sample in `tools/verify-snippets-sample/` and the decision records: unchanged.
- `sources/` and its entries: [#5](https://github.com/NCodeGroup/c64-handbook/issues/5)'s.
- Any other topic folder, an NTSC or 8565 variant, and the gotchas of bad lines, `$01` and the KERNAL's interrupt
  ([#8](https://github.com/NCodeGroup/c64-handbook/issues/8)).
- Any text or code from a source, a production or a ROM.

## Steps

### [ ] 1. Write the snippet, its tests and the article's front matter
- Files: `raster/stable-raster-interrupt/stable-raster.asm` (new), `raster/stable-raster-interrupt/stable-raster.test.frame` (new), `raster/stable-raster-interrupt/stable-raster.test.json` (new), `raster/stable-raster-interrupt/README.md` (new)
- Change: the four files go in one commit because the verify tool reads all four: it refuses a snippet whose article
  has no `README.md` or whose front matter doesn't list `ncode-c64`.
- Create `raster/stable-raster-interrupt/stable-raster.asm` with exactly this text:
  ```asm
  ; Copyright © NCode Group
  ; SPDX-License-Identifier: MIT

  ; A stable raster interrupt: five colour splits a frame, each started by a raster interrupt that lands on a different
  ; cycle, and each colour written on the same cycle of its line all the same. The first interrupt of a split writes
  ; white as soon as it starts, so the frame shows where it landed; a second interrupt, taken during a run of NOPs, and a
  ; compare of $d012 at the end of the next line remove the difference before the split's colour is written.

          * = $c000

  start   sei                     ; no interrupt until the vectors are set
          lda #$2f
          sta $00                 ; the processor port's data direction: bits 0 to 2 are outputs
          lda #$35
          sta $01                 ; RAM under the KERNAL at $e000 to $ffff, I/O at $d000
          lda #$7f
          sta $dc0d               ; CIA 1: no interrupts
          sta $dd0d               ; CIA 2: no interrupts
          lda $dc0d               ; reading each CIA's interrupt register clears what it holds
          lda $dd0d
          lda #<first
          sta $fffe               ; the IRQ vector, in RAM now
          lda #>first
          sta $ffff
          lda lines               ; the first split's line
          sta $d012
          lda #1
          sta $d01a               ; the raster interrupt is the VIC-II's only one enabled
          sta $d019               ; clear a raster interrupt already latched
          cli
  loop    jmp (vector)            ; the main loop: 5 cycles, so each interrupt lands at another point in it

  first   sta save_a              ; the first interrupt, on the split's line
          lda #1
          sta $d020               ; white, on whichever cycle this interrupt started
          stx save_x
          lda #<second
          sta $fffe
          lda #>second
          sta $ffff
          ldx split
          lda after,x             ; the next line
          sta $d012
          lda #1
          sta $d019               ; acknowledge the raster interrupt
          cli                     ; the second interrupt comes during the NOPs, each 2 cycles
          nop
          nop
          nop
          nop
          nop
          nop
          nop
          nop
          nop
          nop
          nop
          nop
          nop
          nop
          nop
          nop
          nop
          nop
          nop
          nop

  second  pla                     ; drop what the second interrupt pushed: its status and return address
          pla
          pla
          ldx #5                  ; wait for the end of the line
  wait    dex
          bne wait
          nop
          nop
          nop
          nop
          lda $d012               ; on the line, whichever cycle the second interrupt started on
          cmp $d012               ; still on it when that cycle was the earlier one, on the next line when the later
          beq stable              ; 3 cycles when taken, 2 when not, so both reach stable on the same cycle
  stable  ldx split
          lda colours,x
          sta $d020               ; the split's colour, on the same cycle of its line in every split
          inx
          cpx #5                  ; five splits
          bne keep
          ldx #0
  keep    stx split
          lda lines,x             ; the next split's line
          sta $d012
          lda #<first
          sta $fffe
          lda #>first
          sta $ffff
          lda #1
          sta $d019
          lda save_a
          ldx save_x
          rti                     ; back to the main loop, through what the first interrupt pushed

  vector  .word loop
  split   .byte 0                 ; the split the next interrupt starts
  save_a  .byte 0
  save_x  .byte 0
  lines   .byte 40, 90, 141, 193, 246  ; 50 to 53 lines apart, so the main loop is at another point at each
  after   .byte 41, 91, 142, 194, 247
  colours .byte 2, 5, 6, 7, 4     ; red, green, blue, yellow, purple
  ```
- Create `raster/stable-raster-interrupt/stable-raster.test.json` with the one line `{ "cycles": 62 }`.
- Write `raster/stable-raster-interrupt/stable-raster.test.frame` by running this from the repository root, which
  writes the frame's 285 lines, the header and the rows of lines 16 to 299 (Facts, "Planning run of the snippet"):
  ```powershell
  $rows = @('#ncode-c64-frame 384 284 16 104') + @('4*384') * 24 + @('4*73 1*311', '1*384', '1*17 2*367') +
      @('2*384') * 47 + @('2*49 1*335', '1*384', '1*17 5*367') + @('5*384') * 48 +
      @('5*65 1*319', '1*384', '1*17 6*367') + @('6*384') * 49 + @('6*81 1*303', '1*384', '1*17 7*367') +
      @('7*384') * 50 + @('7*57 1*327', '1*384', '1*17 4*367') + @('4*384') * 51
  Set-Content -LiteralPath raster/stable-raster-interrupt/stable-raster.test.frame -NoNewline -Value (($rows -join [char]10) + [char]10)
  ```
- Create `raster/stable-raster-interrupt/README.md` with this text, the front matter step 2 keeps:
  ```markdown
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
  ```
- Pattern: `tools/verify-snippets-sample/`, the verify tool's sample, holds the same kinds of file.
- Done when: `$f = 'raster/stable-raster-interrupt/stable-raster.asm'; $t = (Get-Content -Raw -LiteralPath $f).Replace([string][char]13, '').TrimEnd(); $h = [Convert]::ToHexString([Security.Cryptography.SHA256]::HashData([Text.Encoding]::UTF8.GetBytes($t))).ToLowerInvariant(); if ($h -ne '9952e0f57d4df52f9f05ae0563f426b18ea4eda19934ffaab12f416af000f53e') { Write-Output "$f is not the plan's text: its SHA-256 is $h"; exit 1 }; $d = Join-Path ([IO.Path]::GetTempPath()) ('stable-raster-' + [guid]::NewGuid().ToString('N')); New-Item -ItemType Directory -Path $d | Out-Null; $a = Join-Path $d 'stand-in-64tass.mjs'; Set-Content -LiteralPath $a -Value "import { writeFileSync } from 'node:fs'; const a = process.argv; writeFileSync(a[a.indexOf('--output') + 1], Buffer.from('00c078a92f8500a9358501a97f8d0ddc8d0dddad0ddcad0ddda9338dfeffa9c08dffffadb3c08d12d0a9018d1ad08d19d0586caec08db1c0a9018d20d08eb2c0a96b8dfeffa9c08dffffaeb0c0bdb8c08d12d0a9018d19d058eaeaeaeaeaeaeaeaeaeaeaeaeaeaeaeaeaeaeaea686868a205cad0fdeaeaeaeaad12d0cd12d0f000aeb0c0bdbdc08d20d0e8e005d002a2008eb0c0bdb3c08d12d0a9338dfeffa9c08dffffa9018d19d0adb1c0aeb2c04030c0000000285a8dc1f6295b8ec2f70205060704', 'hex'));"; node tools/verify-snippets.mjs --assembler $a raster/stable-raster-interrupt; $pass = $LASTEXITCODE; $copy = Join-Path $d 'changed'; Copy-Item -Recurse -LiteralPath raster/stable-raster-interrupt -Destination $copy; Set-Content -LiteralPath (Join-Path $copy 'stable-raster.test.json') -Value '{ "cycles": 63 }'; $out = node tools/verify-snippets.mjs --assembler $a $copy 2>&1 | Out-String; $fail = $LASTEXITCODE; Remove-Item -Recurse -Force -LiteralPath $d; if ($pass -eq 0 -and $fail -eq 1 -and $out.Contains('takes 62 cycles; stable-raster.test.json says 63')) { exit 0 } else { Write-Output $out; exit 1 }`

### [ ] 2. Write the article
- Files: `raster/stable-raster-interrupt/README.md` (edit)
- Change: keep the front matter and the `# A stable raster interrupt` heading step 1 wrote, word for word, and write the
  article below them from the facts under `### raster/stable-raster-interrupt/README.md` and
  `### Planning run of the snippet`, in the handbook's own words, adding no claim, cycle count or number of its own:
  - an opening paragraph: what the technique gives (code that starts on the same cycle of a chosen raster line, whatever
    instruction the interrupt came in), that it holds for the 6569 on PAL as NCode C64 runs it, and that the snippet
    beside it, linked as `stable-raster.asm`, draws five colour splits a frame;
  - `## Why a raster interrupt jitters`: the compare in cycle 1, the CPU finishing its instruction, the 7-cycle
    sequence, so the handler starts later or earlier by as much as the interrupted instruction had left; the snippet's
    5-cycle main loop, and the white edges as the evidence, five places 8 pixels, one cycle, apart;
  - `## How the snippet removes the jitter`: the setup (port, banking, CIAs off, vector, compare line, enable,
    acknowledge), the first interrupt (white, vector to the second, next line, acknowledge, `cli`, NOPs of 2 cycles,
    so the second starts on one of two cycles), the second (drops the 3 bytes it pushed, waits, reads `$D012` twice:
    the same line after the earlier start, the next after the later, so `beq` takes 3 cycles or 2 and both reach the
    colour write on one cycle), then the next split and `rti` through what the first interrupt pushed; show the
    `lda $d012`, `cmp $d012`, `beq stable` lines of the snippet in one fenced `asm` block;
  - `## What the frame shows`: how to read `stable-raster.test.frame`, linked, the white edges of
    the five split lines and the five coloured edges at one place, and that the blanked screen has no bad line, which
    would stop the CPU for 40 to 43 cycles and which this snippet doesn't handle;
  - `## What it costs`: most of two raster lines of CPU time per split, the RAM under the KERNAL with the vector at
    `$FFFE`, the 20 bytes of NOPs, and the 62 cycles of setup that `stable-raster.test.json`, linked, checks;
  - `## Running the snippet`: the command, what it needs, that CI runs it on every pull request, and that nothing here
    is claimed for NTSC, the 8565 or real hardware;
  - `## Sources`: one bullet for each of sources B, D, P and C, giving its author, title, date and address as a link,
    the NCode C64 page or pages it was read through as links, and the date read, 2026-12-16.
- Pattern: `tools/verify-snippets-sample/README.md` for its plain tone; `docs/decisions/1002-each-articles-front-matter-states-its-chips-video-standard-cycles-and-verification.md` for the wrapping.
- Done when: `$f = 'raster/stable-raster-interrupt/README.md'; $want = @('---', 'chips: [6510, 6526, 6569]', 'video: [PAL]', 'cycles:', '  raster-line-pal: 63', '  interrupt-sequence: 7', '  main-loop: 5', '  nop: 2', '  branch-not-taken: 2', '  branch-taken: 3', '  first-interrupt-spread: 4', '  setup: 62', 'verified: [ncode-c64]', '---', '', '# A stable raster interrupt'); $l = @(Get-Content -LiteralPath $f -TotalCount 16); $t = Get-Content -Raw -LiteralPath $f; $heads = @('## Why a raster interrupt jitters', '## How the snippet removes the jitter', '## What the frame shows', '## What it costs', '## Running the snippet', '## Sources'); $missing = @($heads | Where-Object { $t -cnotmatch ('(?m)^' + [regex]::Escape($_) + '\r?$') }); $links = @('https://www.cebix.net/VIC-Article.txt', 'https://ftp.funet.fi/pub/cbm/documents/chipdata/64doc', 'c64_pla_dissected_r1.1_a4ds.pdf', 'mos_6526_cia_recreated.pdf', 'https://github.com/NCodeGroup/c64/blob/HEAD/docs/references/vic-ii-bauer.md', 'https://github.com/NCodeGroup/c64/blob/HEAD/docs/references/6510-interrupt-timing.md', 'https://github.com/NCodeGroup/c64/blob/HEAD/docs/references/c64-memory-map.md', 'https://github.com/NCodeGroup/c64/blob/HEAD/docs/references/cia-6526.md'); $absent = @($links | Where-Object { -not $t.Contains($_) }); if ((Compare-Object $l $want -SyncWindow 0 -CaseSensitive) -or $missing.Count -or $absent.Count -or -not $t.Contains('cmp $d012')) { Write-Output "front matter, headings $missing, links $absent"; exit 1 }; node .template/check-markdown.mjs $f; if ($LASTEXITCODE -ne 0) { exit 1 }; node tools/check-c64-links.mjs $f; exit $LASTEXITCODE`

### [ ] 3. List the article in the raster topic's README
- Files: `raster/README.md` (new)
- Change: create `raster/README.md` with this text, each list entry and the licence line on one line, as ADR-1001 and
  ADR-1003 ask of a topic folder's `README.md`:
  ```markdown
  # Raster

  Raster interrupts and timing to the cycle.

  - [A stable raster interrupt](stable-raster-interrupt/README.md): code that starts on the same cycle of its raster line, whichever instruction the interrupt came in.

  The Markdown text in this folder is under CC BY 4.0, and every snippet, test and fenced code block under MIT ([ADR-1003](../docs/decisions/1003-code-is-mit-and-text-is-cc-by-4-0.md)).
  ```
- Done when: `$t = Get-Content -Raw -LiteralPath raster/README.md; if ($t -cmatch '(?m)^# Raster\r?$' -and $t.Contains('- [A stable raster interrupt](stable-raster-interrupt/README.md): ') -and $t.Contains('CC BY 4.0') -and $t.Contains('(../docs/decisions/1003-code-is-mit-and-text-is-cc-by-4-0.md)')) { node .template/check-markdown.mjs raster/README.md; exit $LASTEXITCODE } else { exit 1 }`

### [ ] 4. Keep this plan as the handbook's example plan
- Files: `docs/plans/stable-raster-interrupt.md` (new), `docs/README.md` (edit)
- Change: copy `PLAN.md`, from the repository root, to `docs/plans/stable-raster-interrupt.md`, changing only each step
  heading's mark back to `[ ]`, such as `### [x] 1.` to `### [ ] 1.`, so the copy is the plan as it was handed off
  (ADR-1007). In `docs/README.md`, insert this line right after the bullet for `designs/handbook.md`, which ends
  `and the decision records it builds on.`:
  ```markdown
  - [plans/stable-raster-interrupt.md](plans/stable-raster-interrupt.md): the handbook's example plan, the plan of its
    first article's story, which later stories are planned like
    ([ADR-1007](decisions/1007-each-story-adds-one-article-with-its-snippets-and-tests.md)).
  ```
- Done when: `$t = Get-Content -Raw -LiteralPath docs/plans/stable-raster-interrupt.md; $r = Get-Content -Raw -LiteralPath docs/README.md; if ($t.StartsWith('# Plan: Write the stable raster interrupt, the first technique') -and $t -cmatch '(?m)^### \[ \] 1\. Write the snippet' -and $t -cmatch '(?m)^### \[ \] 6\. ' -and $t -cnotmatch '(?m)^### \[[^ ]\]' -and $r.Contains('- [plans/stable-raster-interrupt.md](plans/stable-raster-interrupt.md): ')) { node .template/check-markdown.mjs docs/plans/stable-raster-interrupt.md docs/README.md; exit $LASTEXITCODE } else { exit 1 }`

### [ ] 5. Link the example plan from the design
- Files: `docs/designs/handbook.md` (edit)
- Change: in `## Context`, replace the paragraph
  ```markdown
  The repository is made from NCode's project template and holds no article yet.
  ```
  with
  ```markdown
  The repository is made from NCode's project template. Its first article is
  [A stable raster interrupt](../../raster/stable-raster-interrupt/README.md).
  ```
  and in `## Design`, replace the bullet
  ```markdown
  - Plans: each story is planned with `/plan-issue` (D8), and example plans are kept in `docs/plans/`, the first of them
    from [#6](https://github.com/NCodeGroup/c64-handbook/issues/6).
  ```
  with
  ```markdown
  - Plans: each story is planned with `/plan-issue` (D8), and example plans are kept in `docs/plans/`; the first of
    them, [stable-raster-interrupt.md](../plans/stable-raster-interrupt.md), is the plan of
    [#6](https://github.com/NCodeGroup/c64-handbook/issues/6), the stable raster interrupt.
  ```
- Done when: `$t = Get-Content -Raw -LiteralPath docs/designs/handbook.md; if ($t.Contains('[stable-raster-interrupt.md](../plans/stable-raster-interrupt.md)') -and $t.Contains('[A stable raster interrupt](../../raster/stable-raster-interrupt/README.md)') -and -not $t.Contains('holds no article yet')) { node .template/check-markdown.mjs docs/designs/handbook.md; exit $LASTEXITCODE } else { exit 1 }`

### [ ] 6. Write the changelog entry
- Files: `changelog.d/20261217-issue-6.md` (new)
- Change: create `changelog.d/20261217-issue-6.md` with this text, the entry on one line, as the other entry files
  have it:
  ```markdown
  ### Added

  - The first technique, a stable raster interrupt: [raster/stable-raster-interrupt/](raster/stable-raster-interrupt/README.md) explains why a raster interrupt's code starts on a different cycle from one interrupt to the next and how a second interrupt and a compare of the raster line make it start on the same one, beside a snippet CI runs on NCode C64's 6569, whose frame shows five splits whose interrupts land on five cycles and whose colours change on one; its plan is the handbook's example plan, [docs/plans/stable-raster-interrupt.md](docs/plans/stable-raster-interrupt.md) ([#6](https://github.com/NCodeGroup/c64-handbook/issues/6), [ADR-1007](docs/decisions/1007-each-story-adds-one-article-with-its-snippets-and-tests.md)).
  ```
- Done when: `$t = Get-Content -Raw -LiteralPath changelog.d/20261217-issue-6.md; if ($t -cmatch '(?m)^### Added\r?$' -and $t -cnotmatch '(?m)^## ' -and $t.Contains('[raster/stable-raster-interrupt/](raster/stable-raster-interrupt/README.md)') -and $t.Contains('[#6](https://github.com/NCodeGroup/c64-handbook/issues/6)')) { node .template/check-markdown.mjs; if ($LASTEXITCODE -ne 0) { exit 1 }; node --test tools/; exit $LASTEXITCODE } else { exit 1 }`

## Review checklist
- CI's `Verify snippets` job passes on the pull request: it assembles `stable-raster.asm` with real 64tass, which
  proves the bytes the local stand-in wrote, and prints `raster/stable-raster-interrupt/stable-raster.asm passes on
  6569`.
- The article is in the handbook's own words, follows no source's passage, and states no fact, cycle count or claim
  that the Facts don't give; each cycle count it states has its key in the front matter.
- The committed frame shows five different white edges and five equal coloured edges, as the Facts give them.
- The article links no private repository, issue or epic, and its `## Sources` names every source it draws on.
- `docs/plans/stable-raster-interrupt.md` is this plan with every step `[ ]`, and the design and `docs/README.md` link
  it.

## Follow-ups
- Verify the stable raster interrupt on the 8565: once the commit `tools/ncode-c64` pins accepts the model `8565`, add `8565` to the `chips` of `raster/stable-raster-interrupt/README.md` so CI runs the snippet on it too, and change its tests or text where that run differs, since the issue leaves the 8565 out while the runner accepts only the 6569.
