; Copyright © NCode Group
; SPDX-License-Identifier: MIT

; $01 and the VIC-II's banks. The CPU and the VIC-II don't see the same memory. With $01 = $34 the CPU sees RAM at
; $d000, so a write to $d020 there goes to RAM and the border doesn't change. The VIC-II sees one 16 KB bank, chosen
; by CIA 2, and in banks 0 and 2 it sees the character ROM at $1000 to $1fff instead of RAM. Sprites 0 and 1 overlap
; under the closed border, sprite 1 solid and sprite 0 read from block 64, whose RAM holds only zeros: they collide in
; bank 0, where block 64 is the character ROM, and not in bank 1, where it is RAM.

        * = $c000

start   sei                     ; no interrupt while the ROMs are switched out
        lda #$35
        sta $01                 ; RAM at $a000 to $bfff and $e000 to $ffff, I/O at $d000 to $dfff
        lda #$2f
        sta $00                 ; the processor port's data direction: bits 0 to 2 are outputs
        lda #$03
        sta $dd02               ; CIA 2: bits 0 and 1 of port A are outputs, the VIC-II's bank
        lda #$10
        sta $d018               ; the video matrix at $0400 of the bank, so the pointers are at $07f8
        ldx #62
zero    lda #0
        sta $1000,x             ; block 64 of bank 0: zeros in RAM
        sta $5000,x             ; block 64 of bank 1: zeros in RAM
        lda #$ff
        sta $0340,x             ; block 13 of bank 0: solid
        sta $4340,x             ; block 13 of bank 1: solid
        dex
        bpl zero
        lda #64
        sta $07f8               ; sprite 0 reads block 64 in bank 0
        sta $47f8               ; and in bank 1
        lda #13
        sta $07f9               ; sprite 1 reads block 13 in bank 0
        sta $47f9               ; and in bank 1
        lda #100
        sta $d000               ; both sprites at X 100
        sta $d002
        lda #%00000011
        sta $d015               ; sprites 0 and 1 on
frame   lda #%00000011
        sta $dd00               ; bank 0, $0000 to $3fff: the bits are inverted
        lda #0
        sta $d020               ; black
        lda $d01e               ; reading the sprite collisions clears them
        lda #100
        sta $d001               ; both sprites at Y 100: lines 101 to 121
        sta $d003
        lda #60
w1      cmp $d012
        bne w1
        lda #$34
        sta $01                 ; RAM at $d000 to $dfff too
        lda #7
        sta $d020               ; yellow, into the RAM under $d020: the border stays black
        lda #$35
        sta $01                 ; the I/O again
        lda #130
w2      cmp $d012               ; line 130, below the sprites
        bne w2
        ldx #5                  ; green: no collision
        lda $d01e
        beq c1
        ldx #2                  ; red: the sprites collided
c1      stx $d020
        lda #%00000010
        sta $dd00               ; bank 1, $4000 to $7fff
        lda #160
        sta $d001               ; both sprites at Y 160: lines 161 to 181
        sta $d003
        lda #190
w3      cmp $d012               ; line 190, below the sprites
        bne w3
        ldx #5
        lda $d01e
        beq c2
        ldx #2
c2      stx $d020
        lda #230
w4      cmp $d012
        bne w4
        lda #$34
        sta $01
        lda $d020               ; the RAM under $d020 still holds the yellow written on line 60
        ldx #$35
        stx $01
        sta $d020               ; now the border is yellow
        lda #55
w5      cmp $d012               ; after line 230, $d012 first reads 55 on line 311
        bne w5
        dec frames
        bne frame               ; five frames: the verify tool's last whole frame is the fifth
        jmp *

frames  .byte 5
