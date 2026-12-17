// Copyright © NCode Group
// SPDX-License-Identifier: MIT

// Checks the Claude Code skills in skills/, as ADR-1009 asks: each link in a skill names a file in the handbook, each
// skill's front matter names its folder and says when it applies, each topic folder that holds an article has a skill
// that links its README.md, each article and each snippet, and the catalogue of sources has a skill that links
// sources/README.md. Fenced code, inline code and links with a scheme are skipped, as .template/check-markdown.mjs
// skips them.
// Usage: node tools/check-skills.mjs [<root>]
// root defaults to the current folder. Exit code: 0 for no problem, 1 for a problem, 2 when an argument is wrong or a
// file can't be read.

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { TOPICS } from './verify-snippets.mjs';

const FENCE = /^\s*(`{3,}|~{3,})(.*)$/;
const INLINE_CODE = /`[^`]*`/g;

// FENCE and INLINE_CODE above, and fenceTracker() and decodePath() below, are copies of their twins in
// tools/check-c64-links.mjs, which copies them from .template/check-markdown.mjs, which the template owns and this
// project never edits. A fix to one belongs in each.

// Returns a function that takes a text's lines in order and returns true for each line that opens, is inside or closes
// a fenced code block. A block closes only on a bare run of its opening character at least as long, and an unclosed
// block runs to the end.
function fenceTracker() {
  let open = '';
  return (line) => {
    const match = FENCE.exec(line);
    if (open === '') {
      if (match) open = match[1];
      return match !== null;
    }
    if (match && match[1][0] === open[0] && match[1].length >= open.length && match[2].trim() === '') open = '';
    return true;
  };
}

// Decodes a link path's percent escapes, or returns the path as written when an escape is malformed, such as "100%.md".
function decodePath(path) {
  try {
    return decodeURIComponent(path);
  } catch (error) {
    if (error instanceof URIError) return path;
    throw error;
  }
}

// Returns the value without one pair of matching quotes around it, as unquote() in tools/verify-snippets.mjs does.
function unquote(item) {
  const text = item.trim();
  if (text.length >= 2 && (text[0] === "'" || text[0] === '"') && text[text.length - 1] === text[0]) {
    return text.slice(1, -1);
  }
  return text;
}

/**
 * Returns { name, description } from a skill's front matter. Throws an Error that says what is wrong when the text has
 * no front matter, the front matter never closes, or it has no name or no description.
 */
export function readSkill(text) {
  const lines = text.split(/\r?\n/);
  if (lines[0] !== '---') throw new Error('has no front matter: its first line is not ---');
  const end = lines.indexOf('---', 1);
  if (end === -1) throw new Error('front matter never closes with ---');
  const values = {};
  for (const line of lines.slice(1, end)) {
    const match = /^(name|description):(.*)$/.exec(line);
    if (match) values[match[1]] = unquote(match[2]);
  }
  if (!values.name) throw new Error('front matter has no name');
  if (!values.description) throw new Error('front matter has no description');
  return { name: values.name, description: values.description };
}

/**
 * Returns { line, target, path } (line is 1-based) for each relative link in the Markdown text, skipping fenced code
 * blocks, inline code and links with a scheme, links that start with // and links that start with #. path is the
 * target before its first #, decoded.
 */
export function skillLinks(text) {
  const result = [];
  const inFence = fenceTracker();
  text.split(/\r?\n/).forEach((raw, index) => {
    if (inFence(raw)) return;
    for (const match of raw.replace(INLINE_CODE, '').matchAll(/\]\(([^)\s]+)\)/g)) {
      const target = match[1];
      if (/^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith('//') || target.startsWith('#')) continue;
      result.push({ line: index + 1, target, path: decodePath(target.split('#')[0]) });
    }
  });
  return result;
}
