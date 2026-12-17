// Copyright © NCode Group
// SPDX-License-Identifier: MIT

// Checks the links into NCode C64's references: each https://github.com/NCodeGroup/c64/blob/HEAD/docs/references/
// link in a Markdown file names a page that exists on NCodeGroup/c64's default branch, as ADR-1006 asks.
// node .template/check-markdown.mjs skips every link with a scheme, so it never sees these links. Fenced code and
// inline code are skipped, as check-markdown.mjs skips them.
// Usage: node tools/check-c64-links.mjs [--repository <url or path>] [<file>...]
// With no file it checks the Markdown files check-markdown.mjs checks. It lists the pages with a shallow, blobless git
// clone of the repository, https://github.com/NCodeGroup/c64.git by default, into a temporary folder, and clones
// nothing when no file holds such a link. Exit code: 0 for no problem, 1 for a link to a missing page, 2 when git
// fails, a file can't be read or an argument is wrong.

import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { markdownFiles } from '../.template/check-markdown.mjs';

/** The address each link into NCode C64's references starts with, as ADR-1006 gives it. */
export const REFERENCES = 'https://github.com/NCodeGroup/c64/blob/HEAD/docs/references/';
/** The repository whose pages the check lists when --repository names none. */
export const REPOSITORY = 'https://github.com/NCodeGroup/c64.git';
/** How long, in milliseconds, each git command of listPages may run before it is stopped. */
export const TIMEOUT = 60_000;
const FOLDER = 'docs/references/';
// A link's page runs to the first character that ends a URL in Markdown, or to its #anchor or ?query.
const LINK = /https:\/\/github\.com\/NCodeGroup\/c64\/blob\/HEAD\/docs\/references\/([^\s()<>[\]"'`#?]+)/g;
const FENCE = /^\s*(`{3,}|~{3,})(.*)$/;
const INLINE_CODE = /`[^`]*`/g;

// FENCE and INLINE_CODE above, and fenceTracker() and decodePath() below, are copies of their twins in
// .template/check-markdown.mjs, which the template owns and this project never edits. A fix to one belongs in the
// other: the template's copy is fixed in the template's repository and reaches this project with a template update.
// tools/check-skills.mjs holds a third copy of them, and a fix to one copy belongs in each.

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

/**
 * Returns { line, page, url } (line is 1-based) for each link into NCode C64's references in the Markdown text,
 * skipping fenced code blocks and inline code. page is the path below docs/references/, decoded; url is the link up to
 * that path.
 */
export function referenceLinks(text) {
  const result = [];
  const inFence = fenceTracker();
  text.split(/\r?\n/).forEach((raw, index) => {
    if (inFence(raw)) return;
    for (const match of raw.replace(INLINE_CODE, '').matchAll(LINK)) {
      const path = match[1].replace(/[.,;:!]+$/, '');
      if (path !== '') result.push({ line: index + 1, page: decodePath(path), url: REFERENCES + path });
    }
  });
  return result;
}

/**
 * Returns { file, line, page, url } for each link into NCode C64's references in the files.
 */
export function findLinks(files) {
  return files.flatMap((file) => referenceLinks(readFileSync(file, 'utf8')).map((link) => ({ file, ...link })));
}

/**
 * Returns "<file>:<line>: link to a missing NCode C64 reference: <url>" for each link whose page isn't in pages, a Set
 * of paths below docs/references/.
 */
export function checkReferenceLinks(links, pages) {
  return links
    .filter((link) => !pages.has(link.page))
    .map((link) => `${link.file}:${link.line}: link to a missing NCode C64 reference: ${link.url}`);
}

/**
 * Returns the Set of paths below docs/references/ on the default branch of repository, a URL or a local path, from a
 * shallow, blobless clone into a new temporary folder, which it deletes. Throws when git fails: a failed read lists no
 * page. Each git command runs with no terminal prompt and is stopped after timeout milliseconds, so a stalled network
 * or a credential prompt throws too, and never hangs.
 */
export function listPages(repository = REPOSITORY, timeout = TIMEOUT) {
  const folder = mkdtempSync(join(tmpdir(), 'c64-references-'));
  const git = { env: { ...process.env, GIT_TERMINAL_PROMPT: '0' }, timeout, killSignal: 'SIGKILL' };
  try {
    execFileSync(
      'git',
      ['clone', '--quiet', '--depth', '1', '--filter=blob:none', '--no-checkout', repository, join(folder, 'c64')],
      { ...git, stdio: ['ignore', 'ignore', 'pipe'] },
    );
    const output = execFileSync(
      'git',
      ['-C', join(folder, 'c64'), 'ls-tree', '-r', '-z', '--name-only', 'HEAD', '--', FOLDER],
      { ...git, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
    );
    return new Set(
      output
        .split('\0')
        .filter((name) => name.startsWith(FOLDER))
        .map((name) => name.slice(FOLDER.length)),
    );
  } finally {
    rmSync(folder, { recursive: true, force: true, maxRetries: 3 });
  }
}

// Returns the count and the noun, which is plural unless the count is one, such as "1 file" or "2 files".
function counted(count, noun) {
  return `${count} ${noun}${count === 1 ? '' : 's'}`;
}

/**
 * Checks argv's files, or the Markdown files Git lists, and returns the exit code: 0 for no problem, 1 for a link to a
 * missing page, 2 when git fails, a file can't be read or an argument is wrong. "--repository <url or path>" names the
 * repository whose pages it lists.
 */
export function main(argv, log = console.log) {
  let repository = REPOSITORY;
  let files = [];
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === '--repository') {
      index += 1;
      if (index >= argv.length || argv[index] === '') {
        log('check-c64-links: --repository needs a URL or a path');
        return 2;
      }
      repository = argv[index];
    } else {
      files.push(argv[index]);
    }
  }
  if (files.length === 0) {
    try {
      files = markdownFiles();
    } catch (error) {
      log(`check-c64-links: couldn't list the Markdown files with git ls-files: ${error.message}`);
      return 2;
    }
  }
  let links;
  try {
    links = findLinks(files);
  } catch (error) {
    log(`check-c64-links: couldn't read the Markdown files: ${error.message}`);
    return 2;
  }
  if (links.length === 0) {
    log(`NCode C64 reference links: ${counted(files.length, 'file')}, no link into NCode C64's references`);
    return 0;
  }
  let pages;
  try {
    pages = listPages(repository);
  } catch (error) {
    log(`check-c64-links: couldn't list NCode C64's references with git: ${error.message}`);
    return 2;
  }
  const problems = checkReferenceLinks(links, pages);
  if (problems.length === 0) {
    const found = `${counted(links.length, 'link')} in ${counted(files.length, 'file')}`;
    log(`NCode C64 reference links: ${found}, every page exists`);
    return 0;
  }
  for (const problem of problems) log(problem);
  log(`NCode C64 reference links: ${counted(problems.length, 'broken link')} in ${counted(files.length, 'file')}`);
  return 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main(process.argv.slice(2));
}
