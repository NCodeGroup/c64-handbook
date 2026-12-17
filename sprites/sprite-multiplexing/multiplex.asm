; Copyright © NCode Group
; SPDX-License-Identifier: MIT

; A sprite multiplexer: sixteen sprites in two bands, shown with the VIC-II's eight. The setup sorts the sixteen by
; their Y positions. Each frame, an interrupt above them all puts the first eight of the sorted sixteen on sprites 0 to
; 7; then, each time the beam has passed the last line of one of those, an interrupt puts the next of the sixteen on
; that sprite, further down.

top     = 20                    ; the line of the interrupt above every sprite
xsorted = $c300                 ; 16 bytes of RAM: the sixteen's X positions, in order of Y
ysorted = $c310                 ; 16 bytes of RAM: their Y positions, in order

        * = $c000

start   sei                     ; no interrupt until the vector is set
        lda #$2f
        sta $00                 ; the processor port's data direction: bits 0 to 2 are outputs
        lda #$35
        sta $01                 ; RAM under the KERNAL at $e000 to $ffff, I/O at $d000
        lda #$7f
        sta $dc0d               ; CIA 1: no interrupts
        sta $dd0d               ; CIA 2: no interrupts
        lda $dc0d               ; reading each CIA's interrupt register clears what it holds
        lda $dd0d
        lda #3
        sta $dd02               ; CIA 2: bits 0 and 1 of port A are outputs
        sta $dd00               ; both 1: the VIC-II sees bank 0, $0000 to $3fff
        lda #$10
        sta $d018               ; the video matrix at $0400, so the sprite pointers are at $07f8 to $07ff
        ldx #62
        lda #$ff
shape   sta $0340,x             ; one shape, 24 by 21 pixels all set, in block 13: $0340 to $037e
        dex
        bpl shape
        ldx #7
point   lda #13
        sta $07f8,x             ; every sprite shows block 13
        lda colours,x
        sta $d027,x             ; each sprite keeps its colour for both its uses
        dex
        bpl point

        ldx #0                  ; sort: insert each of the sixteen into the sorted tables, in order of Y
insert  txa
        tay                     ; y: its place, from the end of the sorted part
        beq place
move    lda ysorted-1,y
        cmp ypos,x
        bcc place               ; the one before it is higher on the screen: this is its place
        sta ysorted,y           ; else that one moves down a place
        lda xsorted-1,y
        sta xsorted,y
        dey
        bne move
place   lda ypos,x
        sta ysorted,y
        lda xpos,x
        sta xsorted,y
        inx
        cpx #16
        bne insert

        lda #<irq
        sta $fffe               ; the IRQ vector, in the RAM under the KERNAL
        lda #>irq
        sta $ffff
        lda #top
        sta $d012
        lda #$7b
        sta $d011               ; display on, 25 rows, ECM and BMM both set: a mode that draws the window black
        lda #$ff
        sta $d015               ; all eight sprites on
        lda #1
        sta $d01a               ; the raster interrupt is the VIC-II's only one enabled
        sta $d019               ; clear a raster interrupt already latched
        cli
loop    jmp loop

irq     pha
        txa
        pha
        tya
        pha
        lda #1
        sta $d019               ; acknowledge the raster interrupt
        ldx due                 ; the next of the sorted sixteen to show, 0 above them all
        bne reuse
first   jsr show                ; the first eight, on sprites 0 to 7
        inx
        cpx #8
        bne first
when    lda ysorted-8,x         ; the Y position of the last use of sprite x mod 8
        clc
        adc #22                 ; the line after that use's 21 lines
        cmp $d012
        bcc reuse               ; the beam has passed it already
        beq reuse
        sta $d012               ; else come back on that line
        stx due
        jmp leave
reuse   jsr show                ; the beam has passed the sprite's last use
        inx
        cpx #16
        bne when
        lda #0                  ; all sixteen shown: the next interrupt is above them all
        sta due
        lda #top
        sta $d012
leave   pla
        tay
        pla
        tax
        pla
        rti

show    txa                     ; the sorted sprite x goes on sprite x mod 8
        asl
        and #%00001110          ; twice that sprite's number: its X register's offset from $d000
        tay
        lda xsorted,x
        sta $d000,y
        lda ysorted,x
        sta $d001,y             ; the Y position last
        rts

due     .byte 0                 ; the next of the sorted sixteen to show
colours .byte 1, 2, 3, 4, 5, 6, 7, 8  ; white, red, cyan, pink, green, blue, yellow, orange
xpos    .byte 158, 116, 74, 32, 214, 200, 60, 130, 172, 242, 46, 88, 102, 228, 186, 144
ypos    .byte 112, 79, 103, 70, 118, 88, 73, 109, 85, 121, 100, 76, 106, 91, 115, 82
