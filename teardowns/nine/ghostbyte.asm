; Copyright © NCode Group
; SPDX-License-Identifier: MIT

; The ghostbyte and the invalid mode $70. In a frame with no bad line the VIC-II stays in idle state, and its display
; window shows one byte, the last of its bank, $3fff, or $39ff while ECM is on, as eight pixels repeated along each
; line: its 1 bits black and its 0 bits in the background colour. An invalid mode, such as $70, makes them all black,
; and the gap that XSCROLL leaves at the window's left edge black too.

        * = $c000

start   sei
        lda #%11110000
        sta $3fff               ; the ghostbyte without ECM: four pixels black, then four in the background colour
        lda #%11001100
        sta $39ff               ; the ghostbyte with ECM: two black, two background, twice
        lda #1
        sta $d021               ; background colour: white
        lda #6
        sta $d020               ; border colour: blue
        lda #$0c
        sta $d016               ; 40 columns and XSCROLL 4: a gap of 4 pixels at the window's left edge
        ldx #5                  ; five frames: the verify tool's last whole frame is the fifth
frame   ldy #0
next    lda lines,y
wait    cmp $d012               ; wait for the table's next line
        bne wait
        lda modes,y
        sta $d011
        iny
        cpy #4
        bne next
        dex
        bne frame
        jmp *

; $d012 reads the line's low 8 bits, so after line 170 it first reads 55 on line 311
lines   .byte 50, 110, 170, 55
; $10 sets DEN after line $30, so no line is a bad line, and the window of 24 rows (192 lines) opens at line 55; $50
; adds ECM; $70 adds BMM too, an invalid mode; $00 clears DEN before the next frame's line $30
modes   .byte $10, $50, $70, $00
