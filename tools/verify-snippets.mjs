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
