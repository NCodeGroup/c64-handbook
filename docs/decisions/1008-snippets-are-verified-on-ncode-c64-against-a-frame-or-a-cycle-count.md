# 1008. Snippets are verified on NCode C64 against a frame or a cycle count

- **Status:** Accepted
- **Date:** 2026-12-16
- **Deciders:** Marcin Polewski

## Context

[ADR-1001](1001-the-handbook-is-laid-out-by-topic-each-article-beside-its-snippets-and-tests.md) puts each snippet at
`<topic>/<slug>/<name>.asm`, with its test beside it in the files whose names start with `<name>.test.`, and leaves
their content to the verify tool of [#4](https://github.com/NCodeGroup/c64-handbook/issues/4).
[ADR-1002](1002-each-articles-front-matter-states-its-chips-video-standard-cycles-and-verification.md) has each article
name the VIC-II revisions its claims hold on.

NCode C64, [NCodeGroup/c64](https://github.com/NCodeGroup/c64), runs a start state headless with `tools/trace.mjs`,
which writes a trace of one line per cycle and, with `--frame`, the last whole frame of the run as text, as sections
11.2, 11.3 and 11.5 of its
[emulator design](https://github.com/NCodeGroup/c64/blob/HEAD/docs/designs/emulator-design.md) say. Its start state
accepts `"model": "6569"` alone, read at the commit `tools/ncode-c64` pins on 2026-12-16. On its Open ROMs, the reset
jumps through `($8000)` when `$8004` to `$8008` hold `CBM80`, before it writes any VIC-II register, as its page
[open-roms.md](https://github.com/NCodeGroup/c64/blob/HEAD/docs/references/open-roms.md) says.

NCode C64 is licensed under GPL-3.0-or-later, and the handbook's code under MIT
([ADR-1003](1003-code-is-mit-and-text-is-cc-by-4-0.md)).

[ADR-0008](project-template/0008-external-inputs-are-pinned-and-kept-current.md) pins every external input exactly and
has Dependabot move the pins in reviewed pull requests; Dependabot's `gitsubmodule` ecosystem moves the commit a git
submodule names.

## Decision

`tools/verify-snippets.mjs` assembles each snippet with 64tass, runs it on NCode C64 at a pinned commit, and compares
the run with the snippet's test.

1. A snippet assembles into a PRG whose load address is its first instruction. At cycle 0 the tool writes the PRG and
   a cartridge header at `$8000` to `$8008` into RAM, so the reset jumps to the snippet with the ROMs banked in,
   interrupts disabled and every VIC-II register as it powers on, at 0, so the screen is blanked. A snippet never loads
   over `$8000` to `$8008`, and it ends with an instruction that runs twice in a row, such as `jmp *`. The run lasts
   100,000 cycles.
2. A snippet's test is `<name>.test.frame`, the run's last whole frame exactly as the runner writes it, or
   `<name>.test.json`, `{ "cycles": <n> }`, the cycles from the snippet's first instruction to the first instruction
   that runs twice in a row, badlines included, as NCode C64 runs them; or both. The same test holds on every revision
   the snippet runs on.
3. Each snippet runs on the 6569 and on each other VIC-II revision its article's `chips` names. A revision the pinned
   runner refuses fails the snippet, naming the revision, so no article claims a revision nothing verified.
4. NCode C64 is pinned as the git submodule `tools/ncode-c64`, whose `update = none` keeps Git from checking it out.
   The tool fetches the commit that gitlink names, with the Open ROMs its `tools/fetch-assets.mjs` fetches, into
   `.cache/verify-snippets-ncode-c64/<commit>` in the user's home folder, which no other user can reach, and runs it
   there once its checked-out commit is the pinned one, so the repository holds none of its code. The `gitsubmodule`
   entry of `.github/dependabot.yml` moves the pin to NCodeGroup/c64's newest commit in a pull request whose CI verifies
   every snippet on it.
5. 64tass comes from Ubuntu's archive, at the exact version `.github/workflows/verify-snippets.yml` installs on the
   runner image it names. The pin moves when that workflow moves to a newer Ubuntu release, as a planned migration.
6. `.github/workflows/verify-snippets.yml` runs on every pull request: the tool's tests, every snippet, the sample in
   `tools/verify-snippets-sample/`, and two runs of the sample that must fail, one with a changed test and one naming a
   revision the runner refuses.

## Options considered

- Expected screenshots as PNG files. Rejected: reading one needs an image decoder beyond Node.js's built-in modules,
  and a change to a text frame shows in a review's diff.
- A copy of NCode C64's runner in `tools/`. Rejected: GPL-3.0-or-later code in a repository whose code is MIT.
- The commit in a lock file of the tool's own. Rejected: Dependabot can't move it, so the pin would never move by
  itself.
- 64tass built from its source at a pinned release. Rejected: a compiler and a source download to check, for the
  version the archive already carries.
- A submodule the tool fetches and Dependabot moves, and 64tass from the archive (chosen).

## Consequences

- Every pull request verifies every snippet on each revision its article claims.
- A second VIC-II revision, such as the 8565, is verified once NCode C64's runner accepts it and Dependabot's pull
  request moves the pin past that commit; a test per revision, should their frames differ, is a record that amends
  this one.
- Running the tool needs 64tass on `PATH`, or `--assembler`, and network access to fetch NCode C64 and its Open ROMs,
  unless `--ncode-c64` names a checkout of it.
- `git clone --recurse-submodules` leaves `tools/ncode-c64` empty.

## References

- [#4](https://github.com/NCodeGroup/c64-handbook/issues/4), the verify tool
- [ADR-0008](project-template/0008-external-inputs-are-pinned-and-kept-current.md): External inputs are pinned exactly and kept current
- [ADR-1001](1001-the-handbook-is-laid-out-by-topic-each-article-beside-its-snippets-and-tests.md): The handbook is laid out by topic, each article beside its snippets and tests
- [ADR-1002](1002-each-articles-front-matter-states-its-chips-video-standard-cycles-and-verification.md): Each article's front matter states its chips, video standard, cycles and verification
- [ADR-1003](1003-code-is-mit-and-text-is-cc-by-4-0.md): Code is MIT and text is CC BY 4.0
- [NCodeGroup/c64](https://github.com/NCodeGroup/c64) and [64tass](https://tass64.sourceforge.net/)
