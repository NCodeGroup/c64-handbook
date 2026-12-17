---
chips: [6510, 6569]
video: [PAL]
cycles:
  raster-line-pal: 63
  sprite-fetch-cycles: 16
  ba-warning: 3
  one-sprite: 5
  two-adjacent-sprites: 7
  sprites-0-and-2: 9
  loop: 54
  shift-no-sprite: 9
  shift-one-sprite: 4
  shift-two-sprites: 2
  write-in-warning: 4
  shift-write-in-warning: 5
  pipeline-difference: 1
  earlier-split: 1
verified: [ncode-c64]
---

# Nine

Nine is a demo by Linus Åkesson (lft), released at Fjälldata 2025, and he explains how it makes its effect in his
write-up [Nine Explained](https://www.linusakesson.net/scene/nine/explanation.php). This teardown goes through seven of
the techniques he describes, in the handbook's own words. Two of them are reproduced by the snippets beside this
article, [sprite-dma.asm](sprite-dma.asm) and [ghostbyte.asm](ghostbyte.asm), which CI runs on NCode C64's 6569, the PAL
VIC-II. The other five are described from the write-up, and nothing here verifies them.

## Sprite DMA and its three-cycle warning

On each raster line up to eight sprites can be on, and the VIC-II fetches their pixels itself, by pausing the CPU. Which
cycles of the line it takes depends on which sprites are on. A PAL line has 63 cycles, and 16 of them can be taken for
sprites.

A sprite takes 2 cycles of the bus. The CPU can't be paused at once, so the VIC-II signals first: BA goes low 3 cycles
before it takes the bus. In those 3 cycles the CPU can still make write cycles, and it stops at its first read. The
6510 ignores RDY while it writes and makes at most 3 writes in a row, which is why the warning is 3 cycles long. Once
the CPU is paused, the VIC-II keeps the bus as long as it needs, with no second warning: one sprite takes 5 cycles of
the line, and two adjacent sprites, such as 0 and 1, take 7.

So code that is timed to the cycle has a special case: a write that falls in the warning is still made, and the CPU is
paused only after it. Timed code that meets the start of sprite DMA has to allow for that.

## Neighbours that keep a sprite's timing

With sprites 0 and 2 on and sprite 1 off, the VIC-II can't give the bus back between them, since there is no time for a
new warning. Cycles 60 and 61 are taken whether sprite 1 is on or not, and 54 cycles of the line are left to the CPU. A
sprite that moves between two neighbours that stay on leaves the timing as it is. Sprites 0 and 7 have one neighbour
only, so at most three sprites move freely, such as 1, 3 and 5, between four that stay on: 0, 2, 4 and 6.

[sprite-dma.asm](sprite-dma.asm) shows it with no stable raster interrupt. The screen is blanked, so the border colour
fills every line and no line is a bad line. A loop of 54 cycles, the same as the cycles left on a line with sprites 0
and 2 on, writes white and then black to the border colour. On a line where the CPU has 54 cycles, the two edges stand
still from one line to the next; on a line where it has more, they move 8 pixels a line for each cycle more.

The snippet makes two bands of sprites:

- Band A: sprites 0 and 2 are on for 42 lines, and sprite 1 for 21 of them, inside. Sprite 1 is the sprite that moves
  between two neighbours that stay on.
- Band B: sprite 4 is on for 42 lines, and sprite 5 for 21 of them, inside. Sprite 6 is off, so sprite 5 has no
  neighbour on its far side: the unprotected case.

## What the sprite DMA frame shows

[sprite-dma.test.frame](sprite-dma.test.frame) holds the last whole frame that NCode C64 drew: its first line gives the
frame's width, height and first raster line, and each row after it is a raster line as runs of `<colour>*<pixels>`, so
`1*209 0*175` is 209 pixels of colour 1, white, and then 175 of colour 0, black. The lines below are raster lines.

- With no sprite on, in lines 90 to 99 and 143 to 170, each edge is 72 pixels, 9 cycles, to the left of the row above's,
  wrapping around the row: a line of 63 cycles less a loop of 54.
- In band A, in lines 100 to 142, the edge from black to white is at pixel 137 in every row, so it stands still. Sprite
  1's lines are among them: sprite 1 comes and goes between sprites 0 and 2, and the timing doesn't change.
- In band B, with sprite 4 alone, in lines 171 to 180 and 202 to 212, each edge is 32 pixels, 4 cycles, to the left of
  the row above's. With sprites 4 and 5 both on, in lines 181 to 201, it is 16 pixels, 2 cycles. Sprite 5 has no
  neighbour that stays on at its far side, so it changes the timing, and the more sprites are fetched, the fewer
  cycles the CPU keeps.
- Row 174's edges are 40 pixels, 5 cycles, to the left of row 173's, not 32. The planning trace shows why: in line 173
  the loop's write of black to `$D020` falls in cycle 63, while BA is low for sprite 4, so the write is made, and the
  CPU is halted for 4 cycles of line 174. That is the special case above, and the one row of the frame where it shows.
  CI checks the frame, not this trace.

The frame shows these edges only on the 6569, as NCode C64 runs it. Nothing here is claimed for NTSC, the 8565 or real
hardware.
