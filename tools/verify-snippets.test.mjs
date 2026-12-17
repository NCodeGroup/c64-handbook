// Copyright © NCode Group
// SPDX-License-Identifier: MIT

import assert from 'node:assert/strict';
import test from 'node:test';
import { compareFrames, parseCycles, prgLoad, readFrontMatter, revisionsFor, startState } from './verify-snippets.mjs';

test('readFrontMatter reads flow lists', () => {
  const text =
    '---\nchips: [6510, 6569, 8565]\nvideo: [PAL]\ncycles:\n  raster-line-pal: 63\nverified: [ncode-c64]\n---\n';
  assert.deepEqual(readFrontMatter(text), { chips: ['6510', '6569', '8565'], verified: ['ncode-c64'] });
});

test('readFrontMatter reads block lists', () => {
  const text = [
    '---',
    'chips:',
    '  - 6510',
    '  - 6569',
    'verified:',
    '- ncode-c64',
    '  - "hardware: C64C"',
    '---',
    '',
  ].join('\r\n');
  assert.deepEqual(readFrontMatter(text), { chips: ['6510', '6569'], verified: ['ncode-c64', 'hardware: C64C'] });
});

test('readFrontMatter refuses a file without front matter', () => {
  assert.throws(() => readFrontMatter('# Title\n'), /first line is not ---/);
  assert.throws(() => readFrontMatter('---\nchips: [6510]\n'), /never closes/);
  assert.throws(() => readFrontMatter('---\nverified: [ncode-c64]\n---\n'), /has no chips/);
  assert.throws(() => readFrontMatter('---\nchips: 6569\nverified: [ncode-c64]\n---\n'), /chips is not a list/);
});

test('revisionsFor puts the 6569 first and adds each VIC-II revision chips names', () => {
  assert.deepEqual(revisionsFor(['6510']), ['6569']);
  assert.deepEqual(revisionsFor(['8565', '6510', '6569', '6581']), ['6569', '8565']);
  assert.deepEqual(revisionsFor(['8562', '6567R8']), ['6569', '6567R8', '8562']);
});

test('prgLoad reads the load address and refuses a bad PRG', () => {
  const sample = Uint8Array.from([0x00, 0xc0, 0xa9, 0x02, 0x8d, 0x20, 0xd0, 0x4c, 0x05, 0xc0]);
  assert.deepEqual(prgLoad(sample), { address: 0xc000, end: 0xc007 });
  assert.throws(() => prgLoad(Uint8Array.from([0x00, 0xc0])), /holds 2 bytes/);
  assert.throws(() => prgLoad(Uint8Array.from([0xfe, 0x7f, 0xea, 0xea, 0xea])), /over the cartridge header/);
  assert.throws(() => prgLoad(Uint8Array.from([0xff, 0xff, 0xea, 0xea])), /runs past \$ffff/);
});

test('startState injects the cartridge header and the PRG', () => {
  const state = JSON.parse(startState({ model: '6569', address: 0xc000, prgFile: 'border.prg' }));
  assert.equal(state.scope, 'c64');
  assert.equal(state.model, '6569');
  assert.equal(state.roms, 'open-roms');
  assert.deepEqual(state.stop, { cycles: 100000 });
  assert.deepEqual(state.inject, [
    { cycle: 0, address: 32768, bytes: [0x00, 0xc0, 0x00, 0xc0, 0xc3, 0xc2, 0xcd, 0x38, 0x30] },
    { cycle: 0, address: 49152, file: 'border.prg', skip: 2 },
  ]);
});

test('parseCycles counts from the first instruction to the closing loop', () => {
  const lines = [
    '#ncode-c64-trace {}',
    '110 b r 8001 c0 00',
    '111 b s c000 a9 00 c c000 c3 00 00 ff 37',
    '112 b r c001 02 00',
    '113 b s c002 8d 00',
    '117 b s c005 4c 00',
    '120 b s c005 4c 00',
    '',
  ];
  assert.equal(parseCycles(lines.join('\n'), 0xc000), 6);
  assert.throws(() => parseCycles(lines.join('\n'), 0x1000), /at \$1000, never ran/);
  assert.throws(() => parseCycles(lines.slice(0, 6).join('\n'), 0xc000), /never reached/);
});

test('compareFrames names the first line that differs', () => {
  assert.equal(compareFrames('#h\n2*384\n', '#h\r\n2*384'), '');
  assert.equal(compareFrames('#h\n6*384\n', '#h\n2*384\n'), 'line 2: the test has "6*384", the run "2*384"');
  assert.equal(compareFrames('#h\n', '#h\n2*384\n'), 'line 2: the test has "(no line)", the run "2*384"');
});
