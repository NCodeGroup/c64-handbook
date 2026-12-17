; Copyright © NCode Group
; SPDX-License-Identifier: MIT

; A stable raster interrupt: five colour splits a frame, each started by a raster interrupt that lands on a different
; cycle, and each colour written on the same cycle of its line all the same. The first interrupt of a split writes
; white as soon as it starts, so the frame shows where it landed; a second interrupt, taken during a run of NOPs, and a
; compare of $d012 at the end of the next line remove the difference before the split's colour is written.

        * = $c000

start   sei                     ; no interrupt until the vectors are set
        lda #$2f
        sta $00                 ; the processor port's data direction: bits 0 to 3 and 5 are outputs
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
