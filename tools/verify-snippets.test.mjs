// Copyright © NCode Group
// SPDX-License-Identifier: MIT

import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { homedir, tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test, { after } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  CACHE,
  cacheProblem,
  compareFrames,
  fetchNcodeC64,
  findSnippets,
  headerProblem,
  MODEL_REFUSAL,
  parseCycles,
  prgLoad,
  readFrontMatter,
  readPin,
  revisionsFor,
  SNIPPET_HEADER,
  spawnWithin,
  startState,
  verifySnippet,
} from './verify-snippets.mjs';

// A stand-in for 64tass: writes the PRG of `lda #2`, `sta $d020`, `jmp *` at $c000 to the file after --output, or
// fails when the source holds ERROR.
const FAKE_64TASS = `import { readFileSync, writeFileSync } from 'node:fs';
const args = process.argv.slice(2);
if (readFileSync(args.at(-1), 'utf8').includes('ERROR')) {
  console.error('error: syntax');
  process.exit(1);
}
writeFileSync(args[args.indexOf('--output') + 1], Uint8Array.from([0, 192, 169, 2, 141, 32, 208, 76, 5, 192]));
`;

// A stand-in for NCode C64's tools/trace.mjs: refuses every model but the 6569 with MODEL_REFUSAL, as the pinned runner
// does, and writes the trace's opcode fetches and the all-red frame that the PRG above gives.
const FAKE_TRACE = `import { readFileSync, writeFileSync } from 'node:fs';
const args = process.argv.slice(2);
const value = (name) => args[args.indexOf(name) + 1];
const start = JSON.parse(readFileSync(value('--start'), 'utf8'));
if (start.model !== '6569') {
  console.error('trace: ${MODEL_REFUSAL} must be "6569"');
  process.exit(1);
}
const at = (offset) => (start.inject[1].address + offset).toString(16).padStart(4, '0');
const fetches = ['111 b s ' + at(0) + ' a9 00', '113 b s ' + at(2) + ' 8d 00', '117 b s ' + at(5) + ' 4c 00'];
writeFileSync(value('--out'), ['#ncode-c64-trace {}', ...fetches, '120 b s ' + at(5) + ' 4c 00', ''].join('\\n'));
writeFileSync(value('--frame'), ['#ncode-c64-frame 384 284 16 104', ...Array(284).fill('2*384'), ''].join('\\n'));
`;

/** The one folder every test's temporary folders go in, removed once the file's tests end. */
const TEMPORARY = mkdtempSync(join(tmpdir(), 'verify-snippets-test-'));
after(() => rmSync(TEMPORARY, { recursive: true, force: true, maxRetries: 3 }));

/** A temporary folder for one test, inside TEMPORARY. */
function temporary() {
  return mkdtempSync(join(TEMPORARY, 'folder-'));
}

/** Writes the stand-ins into a new folder: fake-64tass.mjs and tools/trace.mjs, as a checkout of NCode C64 has it. */
function fakes() {
  const folder = temporary();
  mkdirSync(join(folder, 'tools'));
  writeFileSync(join(folder, 'fake-64tass.mjs'), FAKE_64TASS);
  writeFileSync(join(folder, 'tools', 'trace.mjs'), FAKE_TRACE);
  return folder;
}

/**
 * Writes the article of border.asm, with its two tests, into `folder`. Each option changes one line of one file;
 * `header` replaces the lines border.asm starts with, SNIPPET_HEADER by default.
 */
function article(folder, options = {}) {
  const { chips = '[6510, 6569]', verified = '[ncode-c64]', row = '2*384', cycles = 6, asm = '' } = options;
  const frame = ['#ncode-c64-frame 384 284 16 104', ...Array(284).fill(row), ''];
  mkdirSync(folder, { recursive: true });
  const readme = ['---', `chips: ${chips}`, 'video: [PAL]', 'cycles: {}', `verified: ${verified}`, '---', ''];
  writeFileSync(join(folder, 'README.md'), readme.join('\n'));
  const lines = [...(options.header ?? SNIPPET_HEADER), asm, '* = $c000', 'lda #2', 'sta $d020', 'jmp *', ''];
  writeFileSync(join(folder, 'border.asm'), lines.join('\n'));
  writeFileSync(join(folder, 'border.test.frame'), frame.join('\n'));
  writeFileSync(join(folder, 'border.test.json'), `{ "cycles": ${cycles} }\n`);
  return folder;
}

/** Verifies border.asm in `folder` with the stand-ins, run as separate processes as the real tools are. */
function verify(folder, fake) {
  const run = (script, args, cwd) => spawnSync(process.execPath, [script, ...args], { cwd, encoding: 'utf8' });
  return verifySnippet(findSnippets(folder, [folder])[0], {
    workDir: temporary(),
    assemble: (asm, prg) => {
      const result = run(join(fake, 'fake-64tass.mjs'), ['--quiet', '--output', prg, asm], fake);
      return result.status === 0 ? '' : result.stderr.trim();
    },
    runTrace: (start, trace, frame) => {
      const result = run('tools/trace.mjs', ['--start', start, '--out', trace, '--frame', frame], fake);
      return { status: result.status, stderr: result.stderr };
    },
  });
}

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

test('headerProblem names the first of the two header lines a snippet lacks', () => {
  const [copyright, spdx] = SNIPPET_HEADER;
  assert.equal(copyright, '; Copyright © NCode Group');
  assert.equal(spdx, '; SPDX-License-Identifier: MIT');
  assert.equal(headerProblem(`${copyright}\n${spdx}\n\n* = $c000\n`), '');
  assert.equal(headerProblem(`\uFEFF${copyright}\r\n${spdx}\r\n`), '');
  const sample = readFileSync(new URL('./verify-snippets-sample/border.asm', import.meta.url), 'utf8');
  assert.equal(headerProblem(sample), '');
  const line1 = `line 1 must be "${copyright}" (ADR-1003)`;
  const line2 = `line 2 must be "${spdx}" (ADR-1003)`;
  assert.equal(headerProblem('* = $c000\n'), `${line1}, not "* = $c000"`);
  assert.equal(headerProblem(`${spdx}\n${copyright}\n`), `${line1}, not "${spdx}"`);
  assert.equal(
    headerProblem(`${copyright}\n; SPDX-License-Identifier: GPL-3.0-or-later\n`),
    `${line2}, not "; SPDX-License-Identifier: GPL-3.0-or-later"`,
  );
  assert.equal(headerProblem(`${copyright} \n${spdx}\n`), `${line1}, not "${copyright} "`);
  assert.equal(headerProblem(copyright), `${line2}, not "(no line)"`);
  assert.equal(headerProblem(''), `${line1}, not ""`);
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

test('findSnippets finds the snippets of each article in the topic folders', () => {
  const root = temporary();
  for (const file of ['raster/stable/README.md', 'raster/stable/b.asm', 'raster/stable/a.asm', 'skills/x/c.asm']) {
    mkdirSync(join(root, file, '..'), { recursive: true });
    writeFileSync(join(root, file), '');
  }
  writeFileSync(join(root, 'raster', 'notes.asm'), '');
  const found = findSnippets(root);
  assert.deepEqual(
    found.map((snippet) => snippet.name),
    ['a', 'b'],
  );
  assert.equal(found[0].folder, join(root, 'raster', 'stable'));
  assert.ok(found[0].label.endsWith('raster/stable/a.asm'));
  assert.equal(findSnippets(root, [join(root, 'raster', 'stable')]).length, 2);
  assert.throws(() => findSnippets(root, [join(root, 'missing')]), /is not a folder/);
});

test('verifySnippet passes a snippet whose runs match its tests', () => {
  const result = verify(article(temporary()), fakes());
  assert.deepEqual(result, { failures: [], revisions: ['6569'] });
});

test('verifySnippet names the snippet when the frame or the cycle count differs', () => {
  const frame = verify(article(temporary(), { row: '6*384' }), fakes());
  assert.equal(frame.failures.length, 1);
  assert.ok(frame.failures[0].includes('border.asm on 6569: the frame differs from border.test.frame at line 2'));
  const cycles = verify(article(temporary(), { cycles: 7 }), fakes());
  assert.equal(cycles.failures.length, 1);
  assert.ok(cycles.failures[0].includes('border.asm on 6569: takes 6 cycles; border.test.json says 7'));
});

test('verifySnippet fails a revision the runner refuses, naming it', () => {
  const result = verify(article(temporary(), { chips: '[6510, 6569, 8565]' }), fakes());
  assert.deepEqual(result.revisions, ['6569', '8565']);
  assert.equal(result.failures.length, 1);
  assert.ok(result.failures[0].includes('border.asm: the pinned NCode C64 refuses VIC-II revision 8565'));
});

test('verifySnippet fails a snippet without a test, without ncode-c64 or that does not assemble', () => {
  const fake = fakes();
  const bare = article(temporary());
  rmSync(join(bare, 'border.test.frame'));
  rmSync(join(bare, 'border.test.json'));
  assert.match(verify(bare, fake).failures[0], /has no test: add border\.test\.frame or border\.test\.json/);
  assert.match(verify(article(temporary(), { verified: '[sources]' }), fake).failures[0], /doesn't list ncode-c64/);
  assert.match(verify(article(temporary(), { asm: '; ERROR' }), fake).failures[0], /64tass failed: error: syntax/);
  assert.match(verify(article(temporary(), { cycles: '"six"' }), fake).failures[0], /border\.test\.json must be/);
});

test('verifySnippet fails a snippet whose frame cannot be read, naming it', () => {
  const folder = article(temporary());
  rmSync(join(folder, 'border.test.frame'));
  mkdirSync(join(folder, 'border.test.frame'));
  const unreadable = verify(folder, fakes());
  assert.equal(unreadable.failures.length, 1);
  assert.match(unreadable.failures[0], /border\.asm: border\.test\.frame can't be read: /);
  const fake = fakes();
  const withoutFrame = FAKE_TRACE.split('\n')
    .filter((line) => !line.includes("'--frame'"))
    .join('\n');
  writeFileSync(join(fake, 'tools', 'trace.mjs'), withoutFrame);
  const missing = verify(article(temporary()), fake);
  assert.equal(missing.failures.length, 1);
  assert.match(missing.failures[0], /border\.asm on 6569: the run's frame can't be read: /);
});

test('verifySnippet names a runner failure that is no refusal', () => {
  const fake = fakes();
  writeFileSync(join(fake, 'tools', 'trace.mjs'), "console.error('trace: no Open ROMs');\nprocess.exit(1);\n");
  const folder = article(temporary());
  const { label } = findSnippets(folder, [folder])[0];
  assert.deepEqual(verify(folder, fake), {
    failures: [`${label} on 6569: NCode C64's runner failed: trace: no Open ROMs`],
    revisions: ['6569'],
  });
});

test('verifySnippet fails a snippet whose article has no README.md', () => {
  const folder = article(temporary());
  rmSync(join(folder, 'README.md'));
  const { label } = findSnippets(folder, [folder])[0];
  assert.deepEqual(verify(folder, fakes()), { failures: [`${label}: its article has no README.md`], revisions: [] });
});

test('verifySnippet fails a snippet without its header lines, naming the line, and still runs it', () => {
  const fake = fakes();
  const bare = verify(article(temporary(), { header: [] }), fake);
  assert.deepEqual(bare.revisions, ['6569']);
  assert.equal(bare.failures.length, 1);
  assert.match(bare.failures[0], /border\.asm: line 1 must be "; Copyright © NCode Group" \(ADR-1003\), not ""$/);
  const gpl = [SNIPPET_HEADER[0], '; SPDX-License-Identifier: GPL-3.0-or-later'];
  const both = verify(article(temporary(), { header: gpl, cycles: 7 }), fake);
  assert.equal(both.failures.length, 2);
  assert.match(both.failures[0], /border\.asm: line 2 must be "; SPDX-License-Identifier: MIT" \(ADR-1003\)/);
  assert.ok(both.failures[1].includes('border.asm on 6569: takes 6 cycles; border.test.json says 7'));
  const early = verify(article(temporary(), { header: [], verified: '[sources]' }), fake);
  assert.equal(early.failures.length, 2);
  assert.match(early.failures[0], /border\.asm: line 1 must be/);
  assert.match(early.failures[1], /doesn't list ncode-c64/);
});

test('verifySnippet fails a snippet that cannot be read, alone', () => {
  const folder = article(temporary());
  const missing = verifySnippet(
    { folder, name: 'missing', label: 'missing.asm' },
    { workDir: temporary(), assemble: () => '', runTrace: () => ({ status: 0, stderr: '' }) },
  );
  assert.equal(missing.failures.length, 1);
  assert.match(missing.failures[0], /^missing\.asm: can't be read: ENOENT/);
  assert.deepEqual(missing.revisions, []);
});

const REPOSITORY = fileURLToPath(new URL('..', import.meta.url));
const TOOL = fileURLToPath(new URL('./verify-snippets.mjs', import.meta.url));

/** Runs the tool as its own process from the repository root. */
function cli(args) {
  return spawnSync(process.execPath, [TOOL, ...args], { cwd: REPOSITORY, encoding: 'utf8' });
}

test('main verifies an article folder with a stand-in assembler and NCode C64 checkout', () => {
  const fake = fakes();
  const assembler = join(fake, 'fake-64tass.mjs');
  const passing = cli(['--assembler', assembler, '--ncode-c64', fake, article(temporary())]);
  assert.equal(passing.status, 0, passing.stderr);
  assert.ok(passing.stdout.includes('border.asm passes on 6569'));
  const refused = cli([
    '--assembler',
    assembler,
    '--ncode-c64',
    fake,
    article(temporary(), { chips: '[6510, 6569, 8565]' }),
  ]);
  assert.equal(refused.status, 1);
  assert.ok(refused.stderr.includes('refuses VIC-II revision 8565'));
});

test('main refuses a bad command line', () => {
  assert.equal(cli(['--bogus']).status, 2);
  assert.equal(cli(['--assembler']).status, 2);
  const empty = cli([temporary()]);
  assert.equal(empty.status, 2);
  assert.ok(empty.stderr.includes('holds no snippet'));
});

test('main fails a snippet without its header lines, naming the line', () => {
  const fake = fakes();
  const assembler = join(fake, 'fake-64tass.mjs');
  const result = cli(['--assembler', assembler, '--ncode-c64', fake, article(temporary(), { header: [] })]);
  assert.equal(result.status, 1);
  assert.ok(result.stderr.includes('border.asm: line 1 must be "; Copyright © NCode Group" (ADR-1003), not ""'));
});

test('readPin reads the commit tools/ncode-c64 pins and its URL', () => {
  const pin = readPin(REPOSITORY);
  assert.match(pin.commit, /^[0-9a-f]{40}$/);
  assert.equal(pin.url, 'https://github.com/NCodeGroup/c64.git');
});

/** Makes a git repository whose one commit holds a stand-in tools/fetch-assets.mjs; returns its commit and URL. */
function fixture() {
  const repository = temporary();
  const git = (...args) => {
    const result = spawnSync('git', args, { cwd: repository, encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
    return result.stdout.trim();
  };
  git('init', '--quiet');
  mkdirSync(join(repository, 'tools'));
  writeFileSync(
    join(repository, 'tools', 'fetch-assets.mjs'),
    [
      "import { writeFileSync } from 'node:fs';",
      "writeFileSync('assets.txt', process.argv.slice(2).join(' '));",
      '',
    ].join('\n'),
  );
  git('add', '.');
  git('-c', 'user.name=Test', '-c', 'user.email=test@example.com', 'commit', '--quiet', '-m', 'Fixture');
  return { commit: git('rev-parse', 'HEAD'), url: pathToFileURL(repository).href };
}

test('fetchNcodeC64 fetches a commit once, with its Open ROMs', () => {
  const { commit, url } = fixture();
  const cache = temporary();
  const folder = fetchNcodeC64({ commit, url }, cache);
  assert.equal(folder, join(cache, commit));
  assert.equal(readFileSync(join(folder, 'assets.txt'), 'utf8'), 'open-roms-kernal open-roms-basic open-roms-chargen');
  rmSync(join(folder, 'assets.txt'));
  assert.equal(fetchNcodeC64({ commit, url }, cache), folder);
  assert.equal(existsSync(join(folder, 'assets.txt')), false);
  assert.throws(() => fetchNcodeC64({ commit: 'f'.repeat(40), url }, cache), /git fetch/);
});

test('fetchNcodeC64 fetches again a cached checkout whose commit is not the pinned one', () => {
  const { commit, url } = fixture();
  const cache = temporary();
  const folder = fetchNcodeC64({ commit, url }, cache);
  const git = (...args) => spawnSync('git', args, { cwd: folder, encoding: 'utf8' });
  const author = ['-c', 'user.name=Test', '-c', 'user.email=test@example.com'];
  const moved = git(...author, 'commit', '--quiet', '--allow-empty', '-m', 'Moved');
  assert.equal(moved.status, 0, moved.stderr);
  rmSync(join(folder, 'assets.txt'));
  assert.equal(fetchNcodeC64({ commit, url }, cache), folder);
  assert.equal(git('rev-parse', 'HEAD').stdout.trim(), commit);
  assert.equal(readFileSync(join(folder, 'assets.txt'), 'utf8'), 'open-roms-kernal open-roms-basic open-roms-chargen');
});

test('cacheProblem trusts only a folder of the user that no other user can reach', () => {
  const stats = ({ link = false, folder = true, uid = 1000, mode = 0o40700 } = {}) => ({
    isSymbolicLink: () => link,
    isDirectory: () => folder,
    uid,
    mode,
  });
  assert.equal(cacheProblem(stats(), 1000), '');
  assert.equal(cacheProblem(stats({ link: true }), 1000), 'is a link');
  assert.equal(cacheProblem(stats({ folder: false }), 1000), 'is not a folder');
  assert.equal(cacheProblem(stats({ uid: 1001 }), 1000), 'belongs to user 1001, not to you (1000)');
  assert.equal(cacheProblem(stats({ mode: 0o40750 }), 1000), 'lets other users in: its mode is 750');
  assert.equal(cacheProblem(stats({ uid: 0, mode: 0o40777 }), undefined), '');
  assert.ok(CACHE.startsWith(homedir()));
  assert.ok(!CACHE.startsWith(tmpdir()));
});

test('fetchNcodeC64 refuses a cache folder other users can reach', { skip: process.getuid === undefined }, () => {
  const cache = temporary();
  chmodSync(cache, 0o777);
  const pin = { commit: 'f'.repeat(40), url: 'file:///nowhere' };
  assert.throws(() => fetchNcodeC64(pin, cache), /lets other users in: its mode is 777, so NCode C64 isn't run/);
});

test('spawnWithin stops a command that takes too long, naming it', () => {
  const slow = spawnWithin(process.execPath, ['-e', 'setTimeout(() => {}, 30000)'], { timeout: 500 });
  assert.match(slow.failure, / -e setTimeout\(\(\) => \{\}, 30000\) took over 0\.5 seconds and was stopped$/);
  const quick = spawnWithin(process.execPath, ['-e', 'process.exit(3)'], { timeout: 30000 });
  assert.deepEqual({ status: quick.status, failure: quick.failure }, { status: 3, failure: '' });
  const missing = spawnWithin(join(temporary(), 'missing'), [], { timeout: 30000 });
  assert.match(missing.failure, /^couldn't run .*missing: /);
});

test('temporary makes each folder inside the one the file removes once its tests end', () => {
  assert.equal(dirname(temporary()), TEMPORARY);
});
