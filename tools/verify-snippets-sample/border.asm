; Copyright © NCode Group
; SPDX-License-Identifier: MIT

; Sets the border colour to red and loops: the sample snippet of tools/verify-snippets.mjs (ADR-1008).

        * = $c000

        lda #2                  ; red
        sta $d020               ; the border colour register
        jmp *                   ; the loop the run ends in
