# Sprite multiplexing

- Address: <https://cadaver.github.io/rants/sprite.html>
- Author: Lasse Öörni (Cadaver)
- Licence: None stated
- May take: Facts and techniques, explained in the handbook's own words, linked and credited. Never its words, its pseudocode or its code.
- Read: 2026-12-17

An article on showing more than eight sprites on the C64, the third of the rants on the Covert Bitops C64 page, which states no date. It covers the zone split, where a raster interrupt rewrites a row of sprites further down, and general multiplexing: sorting the sprites by Y in several ways, putting the sorted sprites on the eight in turn, rejecting a ninth on one line, when to write a sprite's registers, double buffering, the raster interrupt's code and keeping the interrupts from running late. Codebase64 holds a copy of it.
