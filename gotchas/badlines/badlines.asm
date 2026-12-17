; Copyright © NCode Group
; SPDX-License-Identifier: MIT

; Bad lines. DEN is set during line $30 and cleared again on the next line, so the border never opens and fills the
; frame, while the bad lines stay: every eighth line from 51 to 243, where the low three bits of the line are YSCROLL,
; 3. Each round of a loop writes white and then black to the border colour, which draws a white stripe. In the first
; band every round takes 63 cycles, one line, so the stripe jumps at each bad line; in the second the loop gives each
; bad line a short round, so the stripe stands still.

        * = $c000

start   sei                     ; no interrupt: only the bad lines take cycles from the loops
frame   lda #48
w1      cmp $d012               ; wait for line $30
        bne w1
        lda #$1b
        sta $d011               ; DEN set during line $30: this frame has bad lines; RSEL, YSCROLL 3
        lda #49
w2      cmp $d012
        bne w2
        lda #$0b
        sta $d011               ; DEN clear again: the border stays closed, and the bad lines stay
        lda #60
w3      cmp $d012               ; the first band starts on line 60
        bne w3
        ldy #40                 ; 40 rounds
trap    ldx #2
t1      dex
        bne t1
        lda #1
        sta $d020               ; white
        lda #0
        sta $d020               ; black
        ldx #6
t2      dex
        bne t2
        nop
        nop
        dey
        bne trap                ; 63 cycles a round, as if every line had 63 for the CPU
        lda #108
w4      cmp $d012               ; the second band starts on line 108, after the bad line 107
        bne w4
        lda #5
        sta groups              ; five groups of eight lines
group   ldy #7                  ; seven lines that aren't bad lines
normal  ldx #2
r1      dex
        bne r1
        lda #1
        sta $d020               ; white
        lda #0
        sta $d020               ; black
        ldx #6
r2      dex
        bne r2
        nop
        nop
        dey
        bne normal              ; 63 cycles a round
        nop                     ; the bad line's round: 20 cycles, the bad line takes the other 43
        nop
        nop
        nop
        nop
        dec groups
        bne group
        lda #55
w5      cmp $d012               ; after line 108, $d012 first reads 55 on line 311
        bne w5
        dec frames
        bne frame               ; five frames: the verify tool's last whole frame is the fifth
        jmp *

groups  .byte 0
frames  .byte 5
