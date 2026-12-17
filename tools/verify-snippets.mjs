// Copyright © NCode Group
// SPDX-License-Identifier: MIT

// Verifies the handbook's snippets (ADR-1008): assembles each <topic>/<slug>/<name>.asm with 64tass, runs it on
// NCode C64's headless runner at the commit the submodule tools/ncode-c64 pins, on the 6569 and on each other VIC-II
// revision its article's chips names, and compares the run with <name>.test.frame, the last whole frame, and
// <name>.test.json, { "cycles": <n> }. It runs NCode C64 from a temporary folder and copies none of its code.
// Usage: node tools/verify-snippets.mjs [--assembler <path>] [--ncode-c64 <folder>] [<article folder>...]
// Exit code: 0 when every snippet passes or there is none, 1 when a snippet fails, 2 on a usage or setup error.

import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';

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
 * Assembles and runs one snippet on each revision its article names, and compares each run with the snippet's tests.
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
  const early = (message) => ({ failures: [`${snippet.label}: ${message}`], revisions: [] });
  const frameFile = join(folder, `${name}.test.frame`);
  const expectedFrame = existsSync(frameFile) ? readFileSync(frameFile, 'utf8') : null;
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
  const failures = [];
  for (const revision of revisions) {
    const on = `${snippet.label} on ${revision}`;
    const start = join(workDir, `${name}.${revision}.start.json`);
    const trace = join(workDir, `${name}.${revision}.trace.txt`);
    const frame = join(workDir, `${name}.${revision}.frame.txt`);
    writeFileSync(start, startState({ model: revision, address: load.address, prgFile: `${name}.prg` }));
    const run = runTrace(start, trace, frame);
    if (run.status !== 0) {
      if (run.stderr.includes('start state: model:')) {
        failures.push(
          `${snippet.label}: the pinned NCode C64 refuses VIC-II revision ${revision}, which its article's chips names`,
        );
      } else {
        failures.push(`${on}: NCode C64's runner failed: ${run.stderr.trim()}`);
      }
      continue;
    }
    if (expectedFrame !== null) {
      const difference = compareFrames(expectedFrame, readFileSync(frame, 'utf8'));
      if (difference !== '') failures.push(`${on}: the frame differs from ${name}.test.frame at ${difference}`);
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
