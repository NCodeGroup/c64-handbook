// Copyright © NCode Group
// SPDX-License-Identifier: MIT

import assert from 'node:assert/strict';
import test from 'node:test';
import { readSkill, skillLinks } from './check-skills.mjs';

test('readSkill reads the name and the description', () => {
  const text = ['---', 'name: raster', 'description: "Use when: testing"', '---', '# Raster'].join('\r\n');
  assert.deepEqual(readSkill(text), { name: 'raster', description: 'Use when: testing' });
});

test('readSkill throws without front matter, a name or a description', () => {
  assert.throws(() => readSkill('# Raster\n'), { message: 'has no front matter: its first line is not ---' });
  assert.throws(() => readSkill('---\nname: raster\n'), { message: 'front matter never closes with ---' });
  assert.throws(() => readSkill('---\ndescription: x\n---\n'), { message: 'front matter has no name' });
  assert.throws(() => readSkill('---\nname: raster\ndescription:\n---\n'), {
    message: 'front matter has no description',
  });
});

test('skillLinks finds each relative link with its line, and skips code, addresses and anchors', () => {
  const text = [
    '[a](../../raster/README.md#top)',
    'Inline `[b](../b.md)` code.',
    '```',
    '[c](../c.md)',
    '```',
    '[d](https://example.com/d.md) [e](#here) [f](/raster/x%20y.asm)',
  ].join('\n');
  assert.deepEqual(skillLinks(text), [
    { line: 1, target: '../../raster/README.md#top', path: '../../raster/README.md' },
    { line: 6, target: '/raster/x%20y.asm', path: '/raster/x y.asm' },
  ]);
});
