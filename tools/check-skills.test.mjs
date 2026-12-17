// Copyright © NCode Group
// SPDX-License-Identifier: MIT

import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { checkSkills, main, readSkill, requiredLinks, skillLinks } from './check-skills.mjs';

// Writes each { '<path with />': <text> } entry as a file in a new temporary folder, making parent folders, and returns
// the folder. The tests write their fixture files at run time.
function handbook(files) {
  const folder = mkdtempSync(join(tmpdir(), 'check-skills-'));
  for (const [name, text] of Object.entries(files)) {
    const path = join(folder, ...name.split('/'));
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, text);
  }
  return folder;
}

// Returns a skill's text: its front matter and heading, then one list item for each link, so the first link is on
// line 8.
function skill(name, links) {
  const items = links.map((link) => `- [x](${link})\n`).join('');
  return `---\nname: ${name}\ndescription: Use when testing.\n---\n\n# ${name}\n\n${items}`;
}

const COMPLETE = {
  'raster/README.md': 'Raster.\n',
  'raster/stable/README.md': 'Stable.\n',
  'raster/stable/b.asm': '; b\n',
  'raster/stable/a.asm': '; a\n',
  'raster/stable/a.test.json': '{}\n',
  'sources/README.md': 'Sources.\n',
  'skills/raster/SKILL.md': skill('raster', [
    '../../raster/README.md',
    '../../raster/stable/README.md',
    '../../raster/stable/a.asm',
    '../../raster/stable/b.asm',
  ]),
  'skills/sources/SKILL.md': skill('sources', ['../../sources/README.md']),
};

// Writes the files into a new handbook folder, passes the folder to the callback, removes the folder and returns what
// the callback returned.
function withHandbook(files, callback) {
  const folder = handbook(files);
  try {
    return callback(folder);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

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

test("requiredLinks lists each topic's README, articles and snippets, and the catalogue", () => {
  const files = { ...COMPLETE, 'sound/README.md': 'Sound.\n', 'tools/x/README.md': 'X.\n', 'tools/x/c.asm': '; c\n' };
  const required = withHandbook(files, (folder) => [...requiredLinks(folder)]);
  assert.deepEqual(required, [
    ['raster', ['raster/README.md', 'raster/stable/README.md', 'raster/stable/a.asm', 'raster/stable/b.asm']],
    ['sources', ['sources/README.md']],
  ]);
});

test('checkSkills passes a complete handbook', () => {
  assert.deepEqual(withHandbook(COMPLETE, checkSkills), []);
});

test('checkSkills names a link to a missing article or snippet', () => {
  const links = [
    '../../raster/README.md',
    '../../raster/stable/README.md',
    '../../raster/stable/a.asm',
    '../../raster/stable/b.asm',
    '../../raster/gone/README.md',
  ];
  const files = { ...COMPLETE, 'skills/raster/SKILL.md': skill('raster', links) };
  assert.deepEqual(withHandbook(files, checkSkills), [
    'skills/raster/SKILL.md:12: link to a missing article or snippet: ../../raster/gone/README.md',
  ]);
});

test("checkSkills names each article and snippet a skill doesn't link", () => {
  const links = ['../../raster/README.md', '../../raster/stable/README.md', '../../raster/stable/a.asm'];
  const files = { ...COMPLETE, 'skills/raster/SKILL.md': skill('raster', links), 'raster/other/README.md': 'Other.\n' };
  assert.deepEqual(withHandbook(files, checkSkills), [
    "skills/raster/SKILL.md: doesn't link raster/other/README.md",
    "skills/raster/SKILL.md: doesn't link raster/stable/b.asm",
  ]);
});

test('checkSkills names a topic that holds an article and has no skill', () => {
  const files = { ...COMPLETE, 'sprites/README.md': 'Sprites.\n', 'sprites/multi/README.md': 'Multi.\n' };
  assert.deepEqual(withHandbook(files, checkSkills), [
    'skills/sprites/SKILL.md: missing, and sprites/README.md needs a skill that links it',
  ]);
});

test('checkSkills names a skill without front matter, or whose front matter names another folder', () => {
  const links = [
    '../../raster/README.md',
    '../../raster/stable/README.md',
    '../../raster/stable/a.asm',
    '../../raster/stable/b.asm',
  ];
  const files = {
    ...COMPLETE,
    'skills/raster/SKILL.md': skill('rasters', links),
    'skills/extra/SKILL.md': '# Extra\n',
    'skills/empty/notes.txt': 'Notes.\n',
  };
  assert.deepEqual(withHandbook(files, checkSkills), [
    'skills/empty/SKILL.md: missing',
    'skills/extra/SKILL.md: has no front matter: its first line is not ---',
    'skills/raster/SKILL.md: front matter names rasters, not raster',
  ]);
});

test('checkSkills fails on a folder with nothing to check, and main exits 1', () => {
  const problem = "no skills, and no article or catalogue that needs one: is this the handbook's root?";
  assert.deepEqual(withHandbook({}, checkSkills), [problem]);
  const lines = [];
  assert.equal(withHandbook({}, (folder) => main([folder], (line) => lines.push(line))), 1);
  assert.deepEqual(lines, [problem, 'Skills: 1 problem']);
});

test('checkSkills names a link to an existing file outside the root', () => {
  const name = `check-skills-outside-${process.pid}.md`;
  const links = [
    '../../raster/README.md',
    '../../raster/stable/README.md',
    '../../raster/stable/a.asm',
    '../../raster/stable/b.asm',
    `../../../${name}`,
  ];
  const files = { ...COMPLETE, 'skills/raster/SKILL.md': skill('raster', links) };
  const folder = handbook(files);
  const outside = join(dirname(folder), name);
  try {
    writeFileSync(outside, 'Outside.\n');
    assert.deepEqual(checkSkills(folder), [
      `skills/raster/SKILL.md:12: link to a missing article or snippet: ../../../${name}`,
    ]);
  } finally {
    rmSync(outside, { force: true });
    rmSync(folder, { recursive: true, force: true });
  }
});

test('checkSkills accepts a link that starts with / and resolves inside the root, and names one that does not', () => {
  const links = [
    '/raster/README.md',
    '../../raster/stable/README.md',
    '../../raster/stable/a.asm',
    '../../raster/stable/b.asm',
    '/nowhere.md',
  ];
  const files = { ...COMPLETE, 'skills/raster/SKILL.md': skill('raster', links) };
  assert.deepEqual(withHandbook(files, checkSkills), [
    'skills/raster/SKILL.md:12: link to a missing article or snippet: /nowhere.md',
  ]);
});

test('skillLinks keeps the path of a link with a malformed escape as written', () => {
  assert.deepEqual(skillLinks('[x](100%.md)'), [{ line: 1, target: '100%.md', path: '100%.md' }]);
});

test('main exits 0 and says so', () => {
  const lines = [];
  assert.equal(withHandbook(COMPLETE, (folder) => main([folder], (line) => lines.push(line))), 0);
  assert.deepEqual(lines, ['Skills: every link names a file, and each article and snippet is linked']);
});

test('main exits 1 and names each problem', () => {
  const links = [
    '../../raster/README.md',
    '../../raster/stable/README.md',
    '../../raster/stable/a.asm',
    '../../raster/stable/b.asm',
    '../../raster/gone/README.md',
  ];
  const files = { ...COMPLETE, 'skills/raster/SKILL.md': skill('raster', links) };
  const lines = [];
  assert.equal(withHandbook(files, (folder) => main([folder], (line) => lines.push(line))), 1);
  assert.deepEqual(lines, [
    'skills/raster/SKILL.md:12: link to a missing article or snippet: ../../raster/gone/README.md',
    'Skills: 1 problem',
  ]);
});

test("main exits 2 on two arguments or a folder that doesn't exist", () => {
  const lines = [];
  assert.equal(main(['a', 'b'], (line) => lines.push(line)), 2);
  assert.equal(withHandbook({}, (folder) => main([join(folder, 'gone')], (line) => lines.push(line))), 2);
  assert.equal(lines.length, 2);
  assert.equal(lines[0], "check-skills: takes at most one argument, the handbook's root");
  assert.match(lines[1], /^check-skills: .*gone is not a folder$/);
});
