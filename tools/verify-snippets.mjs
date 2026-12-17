// Copyright © NCode Group
// SPDX-License-Identifier: MIT

// Verifies the handbook's snippets (ADR-1008): assembles each <topic>/<slug>/<name>.asm with 64tass, runs it on
// NCode C64's headless runner at the commit the submodule tools/ncode-c64 pins, on the 6569 and on each other VIC-II
// revision its article's chips names, and compares the run with <name>.test.frame, the last whole frame, and
// <name>.test.json, { "cycles": <n> }. It runs NCode C64 from a temporary folder and copies none of its code.
// Usage: node tools/verify-snippets.mjs [--assembler <path>] [--ncode-c64 <folder>] [<article folder>...]
// Exit code: 0 when every snippet passes or there is none, 1 when a snippet fails, 2 on a usage or setup error.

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
