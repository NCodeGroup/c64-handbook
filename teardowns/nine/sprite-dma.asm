; Copyright © NCode Group
; SPDX-License-Identifier: MIT

; Sprite DMA, and the neighbours that keep a sprite's timing. The screen stays blanked, so the border colour fills every
; line and nothing but the sprites' DMA takes cycles from the CPU. A loop of 54 cycles writes white and then black to
; the border colour: on a line that leaves the CPU 54 cycles, its edges stand still from one line to the next. Sprites
; 0 and 2 are on for 42 lines and sprite 1 for 21 of them; lower down, sprite 4 is on for 42 lines and sprite 5 for 21
; of them, with sprite 6 off.

        * = $c000

start   sei                     ; no interrupt: only the sprites' DMA changes the loop's timing
        lda #100
        sta $d001               ; sprite 0's Y
        sta $d005               ; sprite 2's Y
        lda #110
        sta $d003               ; sprite 1's Y, inside the lines of sprites 0 and 2
        lda #170
        sta $d009               ; sprite 4's Y
        lda #180
        sta $d00b               ; sprite 5's Y, inside the lines of sprite 4
        lda #%00010101
        sta $d017               ; sprites 0, 2 and 4 twice as tall: 42 lines
        lda #%00110111
        sta $d015               ; sprites 0, 1, 2, 4 and 5 on; 3, 6 and 7 off
        ldx #1                  ; white
frame   lda #90
wait    cmp $d012               ; wait for line 90, above the sprites
        bne wait
        lda #0                  ; black
        ldy #160                ; 160 rounds reach below the sprites
loop    stx $d020               ; white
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
        bit $ea                 ; 3 cycles of reads, to make 27
        sta $d020               ; black
        nop
        nop
        nop
        nop
        nop
        nop
        nop
        nop
        nop
        dey
        bne loop                ; 54 cycles a round
        dec frames
        bne frame               ; five frames: the verify tool's last whole frame is the fifth
        jmp *

frames  .byte 5
