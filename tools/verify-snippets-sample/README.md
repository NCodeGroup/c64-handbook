---
chips: [6510, 6569]
video: [PAL]
cycles:
  border-write: 6
verified: [ncode-c64]
---

# Sample snippet: set the border colour

The snippet that `tools/verify-snippets.mjs` verifies in CI beside the handbook's articles, so the tool is proven on a
real run of 64tass and NCode C64, as
[ADR-1008](../../docs/decisions/1008-snippets-are-verified-on-ncode-c64-against-a-frame-or-a-cycle-count.md) says. It
is no article: the topic folders hold those.

[border.asm](border.asm) writes red, colour 2, to the border colour register, `$D020`, and loops on `jmp *`. The VIC-II
starts with every register at 0, so the screen is blanked and the whole frame shows the border:
[border.test.frame](border.test.frame) holds the 284 rows of 384 red pixels that NCode C64's runner writes, and
[border.test.json](border.test.json) the 6 cycles that `lda #2` and `sta $d020` take.

To see the tool fail, change a row of `border.test.frame` or the count in `border.test.json`, and run
`node tools/verify-snippets.mjs tools/verify-snippets-sample`.
