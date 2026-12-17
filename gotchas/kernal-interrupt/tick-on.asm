; Copyright © NCode Group
; SPDX-License-Identifier: MIT

; The KERNAL's interrupt, chained from a raster interrupt with its own tick left on. The snippet is tick-off.asm without
; the two lines that switch CIA 1's interrupts off, so the KERNAL's routine runs twice a frame: on the raster interrupt,
; and again on CIA 1's timer, whose interrupts don't keep to the frame. The border shows $a2, the low byte of the
; KERNAL's clock.

        * = $c000

start   sei                     ; no interrupt until the vector is set
        jsr $ff84               ; IOINIT: the I/O chips as the KERNAL sets them
        jsr $ff8a               ; RESTOR: the KERNAL's own vectors at $0314 and on
        lda $dc0d               ; reading CIA 1's interrupts clears one it holds, and leaves its timer's on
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

raster  lda #1                  ; both interrupts come here: the routine can't tell them apart
        sta $d019
        jmp (kernal)            ; the KERNAL's routine runs for both

kernal  .word 0
