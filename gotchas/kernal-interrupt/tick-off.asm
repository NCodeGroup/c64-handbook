; Copyright © NCode Group
; SPDX-License-Identifier: MIT

; The KERNAL's interrupt, moved onto a raster interrupt. The snippet starts the KERNAL's interrupt as a cartridge's
; start does, with IOINIT and RESTOR, then switches CIA 1's interrupts off, points the vector at $0314 at its own
; routine while interrupts are disabled, and chains that routine to the KERNAL's, whose address it read from $0314
; first. The main loop shows $a2, the low byte of the KERNAL's clock, in the border colour, so the frame shows where
; the KERNAL's routine ran: once a frame, on the raster interrupt.

        * = $c000

start   sei                     ; no interrupt until the vector is set
        jsr $ff84               ; IOINIT: the I/O chips as the KERNAL sets them
        jsr $ff8a               ; RESTOR: the KERNAL's own vectors at $0314 and on
        lda #$7f
        sta $dc0d               ; CIA 1: no interrupts, so the KERNAL's own tick is off
        lda $dc0d               ; reading it clears an interrupt it holds
        lda $0314
        sta kernal              ; the KERNAL's routine, to chain to
        lda $0315
        sta kernal+1
        lda #<raster
        sta $0314               ; both bytes are written before an interrupt can use them
        lda #>raster
        sta $0315
        lda #0
        sta $a2                 ; the clock's low byte starts at 0
        lda #100
        sta $d012               ; a raster interrupt on line 100
        lda #1
        sta $d01a
        sta $d019
        cli
loop    lda $a2
        sta $d020               ; the border shows the clock's low byte
        jmp loop

raster  lda #1                  ; the KERNAL's entry saved A, X and Y and jumped here through $0314
        sta $d019               ; acknowledge the raster interrupt before chaining
        jmp (kernal)            ; the KERNAL's routine: its clock and keyboard, then A, X and Y back and RTI

kernal  .word 0
