// Copyright © NCode Group
// SPDX-License-Identifier: MIT

// Verifies the handbook's snippets (ADR-1008): assembles each <topic>/<slug>/<name>.asm with 64tass, runs it on
// NCode C64's headless runner at the commit the submodule tools/ncode-c64 pins, on the 6569 and on each other VIC-II
// revision its article's chips names, and compares the run with <name>.test.frame, the last whole frame, and
// <name>.test.json, { "cycles": <n> }. It runs NCode C64 from a cache folder in the user's home that no other user
// can reach, and copies none of its code.
// A snippet whose first two lines aren't ADR-1003's header, "; Copyright © NCode Group" and
// "; SPDX-License-Identifier: MIT", fails too.
// Usage: node tools/verify-snippets.mjs [--assembler <path>] [--ncode-c64 <folder>] [<article folder>...]
// Exit code: 0 when every snippet passes or there is none, 1 when a snippet fails, 2 on a usage or setup error.

import { spawnSync } from 'node:child_process';
import {
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

/** The nine topic folders that hold articles (ADR-1001). */
export const TOPICS = Object.freeze([
  'hardware',
  'graphics',
  'sprites',
  'raster',
  'sound',
  'io',
  'optimization',
  'gotchas',
  'teardowns',
]);

/** The VIC-II revisions a snippet can run on, the 6569 first, in ADR-1002's order. */
export const VIC_II = Object.freeze(['6569', '6567R8', '6567R56A', '8565', '8562']);

/** The cycle a run stops at: five whole 6569 frames after the start. */
export const STOP_CYCLES = 100000;

/**
 * What NCode C64's runner prints when its start state names a VIC-II model it can't run: `tools/trace.mjs` prints the
 * error of `parseC64StartState` in `packages/core/src/headless/c64-start-state.ts`, `start state: model: must be
 * "6569"`, as read at bb93a79b52845b3e01a127732f8e150620af2a65, the commit tools/ncode-c64 pinned on 2026-12-16. A
 * failed run whose error holds it is a refused revision; any other is a failed run.
 */
export const MODEL_REFUSAL = 'start state: model:';

const HEADER_ADDRESS = 0x8000;
const HEADER_END = 0x8008;
const CBM80 = Object.freeze([0xc3, 0xc2, 0xcd, 0x38, 0x30]);

/**
 * Returns an address as `$` and four lowercase hexadecimal digits, such as `$c000`.
 * @param {number} value
 * @returns {string}
 */
function hex4(value) {
  return '$' + value.toString(16).padStart(4, '0');
}

/**
 * Returns an item without its surrounding whitespace and without one pair of matching quotes around it.
 * @param {string} item
 * @returns {string}
 */
function unquote(item) {
  const text = item.trim();
  if (text.length >= 2 && (text[0] === "'" || text[0] === '"') && text[text.length - 1] === text[0]) {
    return text.slice(1, -1);
  }
  return text;
}

/**
 * Reads the `chips` and `verified` lists of an article's front matter, as flow lists or `- ` items.
 * @param {string} text The article's text.
 * @returns {{ chips: string[], verified: string[] }}
 */
export function readFrontMatter(text) {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  if (lines[0] !== '---') throw new Error('has no front matter: its first line is not ---');
  const end = lines.indexOf('---', 1);
  if (end === -1) throw new Error('front matter never closes with ---');
  const keys = new Map();
  let last = null;
  for (const line of lines.slice(1, end)) {
    const key = /^([A-Za-z][\w-]*):(.*)$/.exec(line);
    if (key) {
      last = { value: key[2].trim(), items: [] };
      keys.set(key[1], last);
      continue;
    }
    const item = /^\s*-\s+(.*)$/.exec(line);
    if (item && last) last.items.push(unquote(item[1]));
  }
  const list = (name) => {
    const entry = keys.get(name);
    if (!entry) throw new Error(`front matter has no ${name}`);
    if (entry.value === '') return entry.items;
    if (entry.value.startsWith('[') && entry.value.endsWith(']')) {
      return entry.value
        .slice(1, -1)
        .split(',')
        .map(unquote)
        .filter((value) => value !== '');
    }
    throw new Error(`front matter's ${name} is not a list`);
  };
  return { chips: list('chips'), verified: list('verified') };
}

/** The two comment lines each snippet starts with, as ADR-1003 says. */
export const SNIPPET_HEADER = Object.freeze(['; Copyright © NCode Group', '; SPDX-License-Identifier: MIT']);

/**
 * Says why a snippet doesn't start with SNIPPET_HEADER's two lines; a byte order mark and \r line endings are fine.
 * @param {string} text The snippet's text.
 * @returns {string} '' when its first two lines are SNIPPET_HEADER's, else the first line that differs.
 */
export function headerProblem(text) {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/);
  for (let i = 0; i < SNIPPET_HEADER.length; i++) {
    if (lines[i] !== SNIPPET_HEADER[i]) {
      return `line ${i + 1} must be "${SNIPPET_HEADER[i]}" (ADR-1003), not "${lines[i] ?? '(no line)'}"`;
    }
  }
  return '';
}

/**
 * Returns the VIC-II revisions to run a snippet on: the 6569, then each other revision the chips name.
 * @param {string[]} chips
 * @returns {string[]}
 */
export function revisionsFor(chips) {
  return VIC_II.filter((revision) => revision === '6569' || chips.includes(revision));
}

/**
 * Reads a PRG's load address and the address of its last byte, and refuses a PRG the run can't hold.
 * @param {Uint8Array} bytes The PRG: a two-byte load address, then the program.
 * @returns {{ address: number, end: number }}
 */
export function prgLoad(bytes) {
  if (bytes.length < 3) {
    throw new Error(`the PRG holds ${bytes.length} bytes: it needs a two-byte load address and at least one byte`);
  }
  const address = bytes[0] | (bytes[1] << 8);
  const end = address + bytes.length - 3;
  if (end > 0xffff) throw new Error(`the PRG loads at ${hex4(address)} and runs past $ffff`);
  if (address <= HEADER_END && end >= HEADER_ADDRESS) {
    throw new Error(`the PRG loads at ${hex4(address)} to ${hex4(end)}, over the cartridge header at $8000 to $8008`);
  }
  return { address, end };
}

/**
 * Returns the start state the runner reads: the cartridge header and the PRG injected at cycle 0.
 * @param {{ model: string, address: number, prgFile: string, stopCycles?: number }} options
 * @returns {string} The start state as JSON text.
 */
export function startState({ model, address, prgFile, stopCycles = STOP_CYCLES }) {
  const lo = address & 0xff;
  const hi = address >> 8;
  const state = {
    v: 1,
    scope: 'c64',
    model,
    roms: 'open-roms',
    columns: ['bus', 'cpu', 'vic', 'cia1', 'cia2', 'port'],
    inject: [
      { cycle: 0, address: HEADER_ADDRESS, bytes: [lo, hi, lo, hi, ...CBM80] },
      { cycle: 0, address, file: prgFile, skip: 2 },
    ],
    stop: { cycles: stopCycles },
  };
  return JSON.stringify(state, null, 2) + '\n';
}

/**
 * Counts the cycles from the first opcode fetch at `entry` to the first fetch whose next fetch is at the same address.
 * @param {string} trace The runner's trace text.
 * @param {number} entry The snippet's load address.
 * @returns {number}
 */
export function parseCycles(trace, entry) {
  const entryText = hex4(entry).slice(1);
  let start = null;
  let previous = null;
  for (const line of trace.split('\n')) {
    const fetch = /^(\d+) b s ([0-9a-f]{4}) /.exec(line);
    if (!fetch) continue;
    const cycle = Number(fetch[1]);
    const address = fetch[2];
    if (start === null) {
      if (address !== entryText) continue;
      start = cycle;
      previous = { address, cycle };
    } else if (address === previous.address) {
      return previous.cycle - start;
    } else {
      previous = { address, cycle };
    }
  }
  if (start === null) throw new Error(`the first instruction, at ${hex4(entry)}, never ran`);
  throw new Error('the snippet never reached an instruction that runs twice in a row, such as jmp *');
}

/**
 * Compares two frame files row by row.
 * @param {string} expected The test's frame.
 * @param {string} actual The run's frame.
 * @returns {string} The first row that differs, or '' when the frames match.
 */
export function compareFrames(expected, actual) {
  const rows = (text) => text.replace(/\r\n/g, '\n').replace(/\n$/, '').split('\n');
  const want = rows(expected);
  const got = rows(actual);
  const length = Math.max(want.length, got.length);
  for (let i = 0; i < length; i++) {
    if (want[i] !== got[i]) {
      return `line ${i + 1}: the test has "${want[i] ?? '(no line)'}", the run "${got[i] ?? '(no line)'}"`;
    }
  }
  return '';
}

/**
 * Returns a path for messages: relative to the working folder with `/` separators, or the path itself when it lies
 * outside that folder.
 * @param {string} path
 * @returns {string}
 */
function label(path) {
  const shown = relative(process.cwd(), path);
  return (shown.startsWith('..') || isAbsolute(shown) ? path : shown).split(sep).join('/');
}

/**
 * Finds the snippets: the `*.asm` files of the given folders, or of each article folder under the topic folders.
 * @param {string} root The folder that holds the topic folders.
 * @param {string[]} [folders] Article folders to verify alone.
 * @returns {{ folder: string, name: string, label: string }[]}
 */
export function findSnippets(root, folders = []) {
  const isFolder = (path) => existsSync(path) && statSync(path).isDirectory();
  const snippetsIn = (folder) =>
    readdirSync(folder, { withFileTypes: true })
      .filter((entry) => entry.isFile() && entry.name.endsWith('.asm'))
      .map((entry) => entry.name)
      .sort()
      .map((file) => ({ folder, name: file.slice(0, -'.asm'.length), label: label(join(folder, file)) }));
  if (folders.length > 0) {
    return folders.flatMap((folder) => {
      const absolute = resolve(process.cwd(), folder);
      if (!isFolder(absolute)) throw new Error(`${folder} is not a folder`);
      return snippetsIn(absolute);
    });
  }
  return TOPICS.flatMap((topic) => {
    const topicFolder = join(root, topic);
    if (!isFolder(topicFolder)) return [];
    return readdirSync(topicFolder, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort()
      .flatMap((slug) => snippetsIn(join(topicFolder, slug)));
  });
}

/**
 * Reads the cycle count a snippet's test.json holds.
 * @param {string} file
 * @returns {number | null} The cycles, or null when the file is missing.
 */
function expectedCycles(file) {
  if (!existsSync(file)) return null;
  let value;
  try {
    value = JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    value = null;
  }
  const valid =
    value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    Object.keys(value).length === 1 &&
    Number.isSafeInteger(value.cycles) &&
    value.cycles >= 0;
  if (!valid) throw new Error('must be an object holding only "cycles", a whole number of cycles, 0 or more');
  return value.cycles;
}

/**
 * Checks that one snippet starts with SNIPPET_HEADER's lines, then assembles and runs it on each revision its article
 * names, and compares each run with the snippet's tests; a header failure comes first and doesn't stop the run.
 * @param {{ folder: string, name: string, label: string }} snippet
 * @param {{
 *   workDir: string,
 *   assemble: (asm: string, prg: string) => string,
 *   runTrace: (start: string, trace: string, frame: string) => { status: number | null, stderr: string },
 * }} tools `assemble` returns '' or the assembler's error; `runTrace` runs NCode C64's runner.
 * @returns {{ failures: string[], revisions: string[] }}
 */
export function verifySnippet(snippet, { workDir, assemble, runTrace }) {
  const { folder, name } = snippet;
  let header;
  try {
    header = headerProblem(readFileSync(join(folder, `${name}.asm`), 'utf8'));
  } catch (error) {
    return { failures: [`${snippet.label}: can't be read: ${error.message}`], revisions: [] };
  }
  const headerFailures = header === '' ? [] : [`${snippet.label}: ${header}`];
  const early = (message) => ({ failures: [...headerFailures, `${snippet.label}: ${message}`], revisions: [] });
  const frameFile = join(folder, `${name}.test.frame`);
  let expectedFrame = null;
  if (existsSync(frameFile)) {
    try {
      expectedFrame = readFileSync(frameFile, 'utf8');
    } catch (error) {
      return early(`${name}.test.frame can't be read: ${error.message}`);
    }
  }
  let expected;
  try {
    expected = expectedCycles(join(folder, `${name}.test.json`));
  } catch (error) {
    return early(`${name}.test.json ${error.message}`);
  }
  if (expectedFrame === null && expected === null) {
    return early(`has no test: add ${name}.test.frame or ${name}.test.json beside it`);
  }
  const readme = join(folder, 'README.md');
  if (!existsSync(readme)) return early('its article has no README.md');
  let front;
  try {
    front = readFrontMatter(readFileSync(readme, 'utf8'));
  } catch (error) {
    return early(`its article's README.md ${error.message}`);
  }
  if (!front.verified.includes('ncode-c64')) {
    return early("its article's front matter doesn't list ncode-c64 under verified (ADR-1002)");
  }
  const prgFile = join(workDir, `${name}.prg`);
  const assembled = assemble(join(folder, `${name}.asm`), prgFile);
  if (assembled !== '') return early(`64tass failed: ${assembled}`);
  let load;
  try {
    load = prgLoad(readFileSync(prgFile));
  } catch (error) {
    return early(error.message);
  }
  const revisions = revisionsFor(front.chips);
  const failures = [...headerFailures];
  for (const revision of revisions) {
    const on = `${snippet.label} on ${revision}`;
    const start = join(workDir, `${name}.${revision}.start.json`);
    const trace = join(workDir, `${name}.${revision}.trace.txt`);
    const frame = join(workDir, `${name}.${revision}.frame.txt`);
    writeFileSync(start, startState({ model: revision, address: load.address, prgFile: `${name}.prg` }));
    const run = runTrace(start, trace, frame);
    if (run.status !== 0) {
      if (run.stderr.includes(MODEL_REFUSAL)) {
        failures.push(
          `${snippet.label}: the pinned NCode C64 refuses VIC-II revision ${revision}, which its article's chips names`,
        );
      } else {
        failures.push(`${on}: NCode C64's runner failed: ${run.stderr.trim()}`);
      }
      continue;
    }
    if (expectedFrame !== null) {
      try {
        const difference = compareFrames(expectedFrame, readFileSync(frame, 'utf8'));
        if (difference !== '') failures.push(`${on}: the frame differs from ${name}.test.frame at ${difference}`);
      } catch (error) {
        failures.push(`${on}: the run's frame can't be read: ${error.message}`);
      }
    }
    if (expected !== null) {
      try {
        const actual = parseCycles(readFileSync(trace, 'utf8'), load.address);
        if (actual !== expected) failures.push(`${on}: takes ${actual} cycles; ${name}.test.json says ${expected}`);
      } catch (error) {
        failures.push(`${on}: ${error.message}`);
      }
    }
  }
  return { failures, revisions };
}

const OPEN_ROMS = Object.freeze(['open-roms-kernal', 'open-roms-basic', 'open-roms-chargen']);

/**
 * Where NCode C64 is fetched: one folder per commit, in a folder of the user's home that only they can reach, never the
 * shared temporary folder, where another user could plant the runner the tool runs.
 */
export const CACHE = join(homedir(), '.cache', 'verify-snippets-ncode-c64');

const READY = '.verify-snippets-ready';

/** How long one step of fetching NCode C64, a git command or its tools/fetch-assets.mjs, may take: 5 minutes. */
export const FETCH_TIMEOUT_MS = 300000;

/** How long one run of the assembler or of NCode C64's runner may take: 1 minute. */
export const RUN_TIMEOUT_MS = 60000;

/**
 * Runs a command with `spawnSync`, and stops it with SIGKILL once `timeout` milliseconds pass.
 * @param {string} command
 * @param {string[]} args
 * @param {{ cwd?: string, timeout: number }} options
 * @returns {{ status: number | null, stdout: string, stderr: string, failure: string }} `failure` is '' when the
 *   command ran to its end, whatever its exit code, else why it didn't, naming the command.
 */
export function spawnWithin(command, args, { cwd, timeout }) {
  const result = spawnSync(command, args, { cwd, encoding: 'utf8', timeout, killSignal: 'SIGKILL' });
  const shown = [command, ...args].join(' ');
  let failure = '';
  if (result.error?.code === 'ETIMEDOUT') failure = `${shown} took over ${timeout / 1000} seconds and was stopped`;
  else if (result.error) failure = `couldn't run ${shown}: ${result.error.message}`;
  return { status: result.status, stdout: result.stdout ?? '', stderr: result.stderr ?? '', failure };
}

/**
 * Runs a command and returns its output, or throws when it can't run, takes over `FETCH_TIMEOUT_MS` or fails.
 * @param {string} command
 * @param {string[]} args
 * @param {string} cwd
 * @returns {string} The command's standard output.
 */
function run(command, args, cwd) {
  const result = spawnWithin(command, args, { cwd, timeout: FETCH_TIMEOUT_MS });
  if (result.failure !== '') throw new Error(`${result.failure} (in ${cwd})`);
  if (result.status !== 0) {
    const reason = result.stderr.trim() || result.stdout.trim();
    throw new Error(`${command} ${args.join(' ')} failed in ${cwd}: ${reason}`);
  }
  return result.stdout;
}

/**
 * Reads the commit the submodule `tools/ncode-c64` pins and the URL `.gitmodules` gives it.
 * @param {string} root The repository's root folder.
 * @returns {{ commit: string, url: string }}
 */
export function readPin(root) {
  const entry = /^160000 ([0-9a-f]{40}) 0\ttools\/ncode-c64$/m.exec(
    run('git', ['ls-files', '-s', '--', 'tools/ncode-c64'], root),
  );
  if (!entry) throw new Error('tools/ncode-c64 is not a gitlink, so no commit of NCode C64 is pinned');
  const url = run('git', ['config', '--file', '.gitmodules', '--get', 'submodule.ncode-c64.url'], root).trim();
  return { commit: entry[1], url };
}

/**
 * Says why a cache folder can't be trusted: it is a link, it isn't a folder or, where the system has POSIX owners, it
 * belongs to another user or lets another user in.
 * @param {{ isSymbolicLink: () => boolean, isDirectory: () => boolean, uid: number, mode: number }} stats The
 *   folder's `lstatSync`.
 * @param {number | undefined} uid The user's id, `process.getuid()`, or undefined where there is none, as on Windows.
 * @returns {string} '' when the folder can be trusted, else why not.
 */
export function cacheProblem(stats, uid) {
  if (stats.isSymbolicLink()) return 'is a link';
  if (!stats.isDirectory()) return 'is not a folder';
  if (uid === undefined) return '';
  if (stats.uid !== uid) return `belongs to user ${stats.uid}, not to you (${uid})`;
  if ((stats.mode & 0o077) !== 0) return `lets other users in: its mode is ${(stats.mode & 0o777).toString(8)}`;
  return '';
}

/**
 * Returns the commit checked out in a folder, or '' when git can't read one.
 * @param {string} folder
 * @returns {string}
 */
function headOf(folder) {
  try {
    return run('git', ['rev-parse', '--verify', 'HEAD'], folder).trim();
  } catch {
    return '';
  }
}

/**
 * Fetches NCode C64 at a commit, with its Open ROMs, into `<cache>/<commit>`, once. It creates `cache` for its user
 * alone and refuses one another user owns or can reach, and uses a folder it fetched before only when that fetch
 * finished and the folder's checked-out commit is `commit`.
 * @param {{ commit: string, url: string }} pin
 * @param {string} [cache]
 * @returns {string} The folder that holds the checkout.
 */
export function fetchNcodeC64({ commit, url }, cache = CACHE) {
  mkdirSync(cache, { recursive: true, mode: 0o700 });
  const problem = cacheProblem(lstatSync(cache), process.getuid?.());
  if (problem !== '') throw new Error(`the cache folder ${cache} ${problem}, so NCode C64 isn't run from it`);
  const folder = join(cache, commit);
  if (existsSync(join(folder, READY)) && headOf(folder) === commit) return folder;
  rmSync(folder, { recursive: true, force: true });
  mkdirSync(folder, { mode: 0o700 });
  run('git', ['init', '--quiet'], folder);
  run('git', ['fetch', '--quiet', '--depth', '1', url, commit], folder);
  run('git', ['checkout', '--quiet', 'FETCH_HEAD'], folder);
  run(process.execPath, ['tools/fetch-assets.mjs', ...OPEN_ROMS], folder);
  writeFileSync(join(folder, READY), `${commit}\n`, { mode: 0o600 });
  return folder;
}

/**
 * Runs the assembler on a source file.
 * @param {string} assembler The assembler's path; a `.mjs` file runs on Node.js.
 * @param {string} asm
 * @param {string} prg
 * @returns {string} '' or the assembler's error.
 */
function runAssembler(assembler, asm, prg) {
  const options = ['--quiet', '--output', prg, asm];
  const result = assembler.endsWith('.mjs')
    ? spawnWithin(process.execPath, [assembler, ...options], { timeout: RUN_TIMEOUT_MS })
    : spawnWithin(assembler, options, { timeout: RUN_TIMEOUT_MS });
  if (result.failure !== '') return result.failure;
  if (result.status !== 0) return result.stderr.trim() || result.stdout.trim() || `exited with code ${result.status}`;
  return '';
}

/**
 * Runs NCode C64's headless runner from its folder.
 * @param {string} folder
 * @param {string} start
 * @param {string} trace
 * @param {string} frame
 * @returns {{ status: number, stderr: string }}
 */
function runNcodeC64(folder, start, trace, frame) {
  const args = ['tools/trace.mjs', '--start', start, '--out', trace, '--frame', frame];
  const result = spawnWithin(process.execPath, args, { cwd: folder, timeout: RUN_TIMEOUT_MS });
  if (result.failure !== '') return { status: 1, stderr: result.failure };
  return { status: result.status ?? 1, stderr: result.stderr };
}

/**
 * Runs the tool.
 * @param {string[]} args The command line, without `node` and the script.
 * @returns {number} The exit code.
 */
export function main(args) {
  const usage =
    'Usage: node tools/verify-snippets.mjs [--assembler <path>] [--ncode-c64 <folder>] [<article folder>...]';
  const fail = (message) => {
    console.error(`verify-snippets: ${message}`);
    console.error(usage);
    return 2;
  };
  let assembler = '64tass';
  let ncodeC64 = null;
  const folders = [];
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--assembler' || arg === '--ncode-c64') {
      if (i + 1 >= args.length) return fail(`${arg} needs a value`);
      const value = args[++i];
      if (arg === '--assembler') assembler = value;
      else ncodeC64 = resolve(process.cwd(), value);
    } else if (arg.startsWith('-')) {
      return fail(`unknown option ${arg}`);
    } else {
      folders.push(arg);
    }
  }
  const root = fileURLToPath(new URL('..', import.meta.url));
  let snippets;
  try {
    snippets = findSnippets(root, folders);
  } catch (error) {
    return fail(error.message);
  }
  if (snippets.length === 0) {
    if (folders.length > 0) return fail(`${folders.join(', ')} holds no snippet`);
    console.log('verify-snippets: no snippet to verify');
    return 0;
  }
  let ncodeFolder = ncodeC64;
  if (ncodeFolder === null) {
    try {
      ncodeFolder = fetchNcodeC64(readPin(root));
    } catch (error) {
      console.error(`verify-snippets: couldn't fetch NCode C64: ${error.message}`);
      return 2;
    }
  }
  const workDir = mkdtempSync(join(tmpdir(), 'verify-snippets-'));
  let failed = false;
  try {
    for (const snippet of snippets) {
      const { failures, revisions } = verifySnippet(snippet, {
        workDir,
        assemble: (asm, prg) => runAssembler(assembler, asm, prg),
        runTrace: (start, trace, frame) => runNcodeC64(ncodeFolder, start, trace, frame),
      });
      for (const failure of failures) console.error(`verify-snippets: ${failure}`);
      if (failures.length > 0) failed = true;
      else console.log(`verify-snippets: ${snippet.label} passes on ${revisions.join(', ')}`);
    }
  } finally {
    rmSync(workDir, { recursive: true, force: true });
  }
  return failed ? 1 : 0;
}

if (import.meta.main) process.exitCode = main(process.argv.slice(2));
