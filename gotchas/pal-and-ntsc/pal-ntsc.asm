; Copyright © NCode Group
; SPDX-License-Identifier: MIT

; PAL and NTSC. A PAL VIC-II, the 6569, draws 312 lines of 63 cycles; the NTSC 6567R8 draws 263 lines of 65 cycles.
; Each round of a loop writes white and then black to the border colour, which draws a white stripe, and takes as many
; cycles as the line it was timed for. The first band runs a loop timed for NTSC's 65 cycles: on PAL it is 2 cycles
; too long for each line, so the stripe moves along the line. The second band runs the loop the start picked, by
; looking for a line that only PAL has: 63 cycles on PAL, so the stripe stands still.

        * = $c000

start   sei                     ; no interrupt; the screen stays blanked, so no line is a bad line
d0      lda $d011
        bpl d0                  ; wait for line 256: bit 7 of $d011 is bit 8 of the line
d1      lda $d011
        bpl ntsc                ; back at line 0 before line 264: an NTSC VIC-II
        lda $d012
        cmp #8
        bcc d1                  ; lines 256 to 262 are on both; 263 is PAL's, but the test waits for 264
        lda #<loop63            ; line 264 or later: only PAL has it
        ldx #>loop63
        bne pick
ntsc    lda #<loop65
        ldx #>loop65
pick    sta fixed+1             ; the second band's jsr calls the loop picked here
        stx fixed+2
frame   lda #60
w1      cmp $d012               ; the first band starts on line 60
        bne w1
        ldy #40                 ; 40 rounds
        jsr loop65              ; timed for NTSC, whatever the VIC-II
        lda #110
w2      cmp $d012               ; the second band starts on line 110
        bne w2
        ldy #40
fixed   jsr loop63              ; the loop for the VIC-II the start found
        dec frames
        bne frame               ; four frames after the start's: the verify tool's last whole frame is the fifth
        jmp *

loop63  ldx #2                  ; one round a line on PAL: 63 cycles
p1      dex
        bne p1
        lda #1
        sta $d020               ; white
        lda #0
        sta $d020               ; black
        ldx #6
p2      dex
        bne p2
        nop
        nop
        dey
        bne loop63
        rts

loop65  ldx #2                  ; one round a line on the 6567R8: 65 cycles
n1      dex
        bne n1
        lda #1
        sta $d020               ; white
        lda #0
        sta $d020               ; black
        ldx #6
n2      dex
        bne n2
        nop
        nop
        nop
        dey
        bne loop65
        rts

frames  .byte 4
