// Copyright © NCode Group
// SPDX-License-Identifier: MIT

import assert from 'node:assert/strict';
import test from 'node:test';
import { readFrontMatter, revisionsFor } from './verify-snippets.mjs';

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
