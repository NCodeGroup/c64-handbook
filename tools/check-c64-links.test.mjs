// Copyright © NCode Group
// SPDX-License-Identifier: MIT

import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { REFERENCES, checkReferenceLinks, findLinks, listPages, main, referenceLinks } from './check-c64-links.mjs';

// Writes each { <name>: <text> } entry as a file in a new temporary folder and returns the folder. The tests write
// their fixture files at run time, so no committed file holds a link to a missing page.
function fixture(files) {
  const folder = mkdtempSync(join(tmpdir(), 'check-c64-links-'));
  for (const [name, text] of Object.entries(files)) writeFileSync(join(folder, name), text);
  return folder;
}

test('referenceLinks finds each link with its line and page', () => {
  const text = [
    '# Raster interrupts',
    '',
    `See [the VIC-II](${REFERENCES}vic-ii-models.md#timing) and <${REFERENCES}cia-6526.md>.`,
    `A bare link to ${REFERENCES}formats/crt%20v2.md, too.`,
  ].join('\n');
  assert.deepEqual(referenceLinks(text), [
    { line: 3, page: 'vic-ii-models.md', url: `${REFERENCES}vic-ii-models.md` },
    { line: 3, page: 'cia-6526.md', url: `${REFERENCES}cia-6526.md` },
    { line: 4, page: 'formats/crt v2.md', url: `${REFERENCES}formats/crt%20v2.md` },
  ]);
});

test('referenceLinks skips fenced code and inline code', () => {
  const text = [
    '```text',
    `${REFERENCES}in-a-fence.md`,
    '```',
    `Link a page as \`${REFERENCES}<page>.md\`.`,
  ].join('\n');
  assert.deepEqual(referenceLinks(text), []);
});

test('referenceLinks leaves out links to other places', () => {
  const text = [
    '[The folder](https://github.com/NCodeGroup/c64/tree/HEAD/docs/references)',
    '[A pinned page](https://github.com/NCodeGroup/c64/blob/main/docs/references/cia-6526.md)',
    '[The readme](https://github.com/NCodeGroup/c64/blob/HEAD/README.md)',
  ].join('\n');
  assert.deepEqual(referenceLinks(text), []);
});

test('checkReferenceLinks names each link to a missing page', () => {
  const folder = fixture({
    'article.md': `[ok](${REFERENCES}vic-ii-models.md)\n[gone](${REFERENCES}vic-ii-renamed.md)\n`,
  });
  try {
    const file = join(folder, 'article.md');
    const links = findLinks([file]);
    assert.equal(links.length, 2);
    assert.deepEqual(checkReferenceLinks(links, new Set(['vic-ii-models.md'])), [
      `${file}:2: link to a missing NCode C64 reference: ${REFERENCES}vic-ii-renamed.md`,
    ]);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});

// Makes a git repository in a new temporary folder whose one commit holds each named file, and returns its folder.
function fixtureRepository(names) {
  const folder = mkdtempSync(join(tmpdir(), 'check-c64-links-repository-'));
  for (const name of names) {
    mkdirSync(join(folder, dirname(name)), { recursive: true });
    writeFileSync(join(folder, name), `Fixture page ${name}\n`);
  }
  const identity = ['-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.com', '-c', 'commit.gpgsign=false'];
  const git = (...args) => execFileSync('git', ['-C', folder, ...identity, ...args], { stdio: 'ignore' });
  git('init', '--quiet');
  git('add', '--all');
  git('commit', '--quiet', '-m', 'Fixture');
  return folder;
}

// A path no repository is at, so a clone of it fails.
const MISSING = join(tmpdir(), `check-c64-links-missing-${process.pid}`);

test('listPages lists the paths below docs/references/', () => {
  const repository = fixtureRepository([
    'docs/references/vic-ii-models.md',
    'docs/references/formats/crt.md',
    'README.md',
  ]);
  try {
    assert.deepEqual([...listPages(repository)].sort(), ['formats/crt.md', 'vic-ii-models.md']);
  } finally {
    rmSync(repository, { recursive: true, force: true, maxRetries: 3 });
  }
});

test('listPages throws when git fails', () => {
  assert.throws(() => listPages(MISSING));
});

test('main exits 1 and names each link to a missing page', () => {
  const repository = fixtureRepository(['docs/references/vic-ii-models.md']);
  const folder = fixture({
    'article.md': `[ok](${REFERENCES}vic-ii-models.md)\n[gone](${REFERENCES}vic-ii-renamed.md)\n`,
  });
  try {
    const file = join(folder, 'article.md');
    const lines = [];
    assert.equal(main(['--repository', repository, file], (line) => lines.push(line)), 1);
    assert.deepEqual(lines, [
      `${file}:2: link to a missing NCode C64 reference: ${REFERENCES}vic-ii-renamed.md`,
      'NCode C64 reference links: 1 broken link in 1 file',
    ]);
  } finally {
    rmSync(repository, { recursive: true, force: true, maxRetries: 3 });
    rmSync(folder, { recursive: true, force: true });
  }
});

test('main exits 0 when every page exists', () => {
  const repository = fixtureRepository(['docs/references/vic-ii-models.md']);
  const folder = fixture({ 'article.md': `[ok](${REFERENCES}vic-ii-models.md#timing)\n` });
  try {
    const lines = [];
    assert.equal(main(['--repository', repository, join(folder, 'article.md')], (line) => lines.push(line)), 0);
    assert.deepEqual(lines, ['NCode C64 reference links: 1 link in 1 file, every page exists']);
  } finally {
    rmSync(repository, { recursive: true, force: true, maxRetries: 3 });
    rmSync(folder, { recursive: true, force: true });
  }
});

test('main clones nothing when no file links a page', () => {
  const folder = fixture({
    'article.md': '[The folder](https://github.com/NCodeGroup/c64/tree/HEAD/docs/references)\n',
  });
  try {
    const lines = [];
    assert.equal(main(['--repository', MISSING, join(folder, 'article.md')], (line) => lines.push(line)), 0);
    assert.deepEqual(lines, ["NCode C64 reference links: 1 file, no link into NCode C64's references"]);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});

test('main exits 2 when git fails', () => {
  const folder = fixture({ 'article.md': `[ok](${REFERENCES}vic-ii-models.md)\n` });
  try {
    const lines = [];
    assert.equal(main(['--repository', MISSING, join(folder, 'article.md')], (line) => lines.push(line)), 2);
    assert.equal(lines.length, 1);
    assert.ok(lines[0].startsWith("check-c64-links: couldn't list NCode C64's references with git: "), lines[0]);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});

test('main exits 2 when --repository has no value', () => {
  const lines = [];
  assert.equal(main(['--repository'], (line) => lines.push(line)), 2);
  assert.deepEqual(lines, ['check-c64-links: --repository needs a URL or a path']);
});

test('main exits 2 when a file cannot be read', () => {
  const lines = [];
  assert.equal(main([MISSING], (line) => lines.push(line)), 2);
  assert.equal(lines.length, 1);
  assert.ok(lines[0].startsWith("check-c64-links: couldn't read the Markdown files: "), lines[0]);
});

test('listPages stops a git command that stalls', async () => {
  // A server on this machine's loopback address, in a process of its own, that takes git's connection and answers
  // nothing, as a stalled network does. It drops the connection after ten seconds, so a clone with no timeout fails
  // another way and the test fails instead of hanging.
  const script = [
    "const server = require('node:net').createServer((socket) => setTimeout(() => socket.destroy(), 10000));",
    "server.listen(0, '127.0.0.1', () => console.log(server.address().port));",
  ].join('\n');
  const server = spawn(process.execPath, ['-e', script], { stdio: ['ignore', 'pipe', 'inherit'] });
  try {
    const port = await new Promise((resolve, reject) => {
      server.stdout.once('data', (data) => resolve(Number(String(data).trim())));
      server.once('error', reject);
      server.once('exit', (code) => reject(new Error(`the server exited with ${code}`)));
    });
    assert.throws(() => listPages(`git://127.0.0.1:${port}/c64.git`, 1000), { code: 'ETIMEDOUT' });
  } finally {
    server.kill();
  }
});

test('main counts links and files in the plural above one', () => {
  const repository = fixtureRepository(['docs/references/vic-ii-models.md', 'docs/references/cia-6526.md']);
  const folder = fixture({
    'one.md': `[ok](${REFERENCES}vic-ii-models.md)\n`,
    'two.md': `[ok](${REFERENCES}cia-6526.md)\n`,
  });
  try {
    const files = [join(folder, 'one.md'), join(folder, 'two.md')];
    const lines = [];
    assert.equal(main(['--repository', repository, ...files], (line) => lines.push(line)), 0);
    assert.deepEqual(lines, ['NCode C64 reference links: 2 links in 2 files, every page exists']);
  } finally {
    rmSync(repository, { recursive: true, force: true, maxRetries: 3 });
    rmSync(folder, { recursive: true, force: true });
  }
});

// Returns "<line>:<page>" for each link referenceLinks finds in the lines, joined with eol.
function found(lines, eol = '\n') {
  return referenceLinks(lines.join(eol)).map((link) => `${link.line}:${link.page}`);
}

test('referenceLinks keeps a path with a malformed escape as written', () => {
  assert.deepEqual(referenceLinks(`See ${REFERENCES}100%.md for the table.`), [
    { line: 1, page: '100%.md', url: `${REFERENCES}100%.md` },
  ]);
});

test('referenceLinks drops the punctuation that ends a sentence', () => {
  const lines = [`See ${REFERENCES}cia-6526.md.`, `Or ${REFERENCES}sid-6581-8580.md;!`, `Not ${REFERENCES}...`];
  assert.deepEqual(found(lines), ['1:cia-6526.md', '2:sid-6581-8580.md']);
});

test('referenceLinks reads CRLF line endings', () => {
  const lines = ['```', `${REFERENCES}in-a-fence.md`, '```', `${REFERENCES}after.md`];
  assert.deepEqual(found(lines, '\r\n'), ['4:after.md']);
});

test('referenceLinks skips a ~~~ fence, which a ``` line does not close', () => {
  const lines = ['~~~', '```', `${REFERENCES}in-a-fence.md`, '~~~', `${REFERENCES}after.md`];
  assert.deepEqual(found(lines), ['5:after.md']);
});

test('referenceLinks closes a fence only on a run at least as long as the one that opened it', () => {
  const lines = ['````markdown', '```', `${REFERENCES}in-a-fence.md`, '```', '````', `${REFERENCES}after.md`];
  assert.deepEqual(found(lines), ['6:after.md']);
});

test('referenceLinks keeps a fence open past a run with text after it', () => {
  const lines = ['```', '``` text', `${REFERENCES}in-a-fence.md`, '```', `${REFERENCES}after.md`];
  assert.deepEqual(found(lines), ['5:after.md']);
});

test('referenceLinks skips the rest of the text after a fence that never closes', () => {
  const lines = [`${REFERENCES}before.md`, '```', `${REFERENCES}in-a-fence.md`];
  assert.deepEqual(found(lines), ['1:before.md']);
});

test('main exits 2 when git cannot list the Markdown files', () => {
  // GIT_DIR names a folder that holds no repository, so git ls-files fails wherever the tests run.
  const saved = process.env.GIT_DIR;
  process.env.GIT_DIR = MISSING;
  try {
    const lines = [];
    assert.equal(main([], (line) => lines.push(line)), 2);
    assert.equal(lines.length, 1);
    assert.ok(lines[0].startsWith("check-c64-links: couldn't list the Markdown files with git ls-files: "), lines[0]);
  } finally {
    if (saved === undefined) delete process.env.GIT_DIR;
    else process.env.GIT_DIR = saved;
  }
});
