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

// Returns true when the path names a file.
function isFile(path) {
  return existsSync(path) && statSync(path).isFile();
}

// Returns true when the path names a folder.
function isFolder(path) {
  return existsSync(path) && statSync(path).isDirectory();
}

/**
 * Returns a Map from each skill's name to the paths it must link, relative to root with /. A topic folder that holds an
 * article, a subfolder with a README.md, needs a skill of its name that links the topic's README.md, each article's
 * README.md and each of the article's *.asm snippets; the catalogue needs a skill named sources that links
 * sources/README.md.
 */
export function requiredLinks(root) {
  const required = new Map();
  for (const topic of TOPICS) {
    const folder = join(root, topic);
    if (!isFolder(folder)) continue;
    const articles = readdirSync(folder, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && isFile(join(folder, entry.name, 'README.md')))
      .map((entry) => entry.name)
      .sort();
    if (articles.length === 0) continue;
    const paths = [`${topic}/README.md`];
    for (const slug of articles) {
      paths.push(`${topic}/${slug}/README.md`);
      const snippets = readdirSync(join(folder, slug), { withFileTypes: true })
        .filter((entry) => entry.isFile() && entry.name.endsWith('.asm'))
        .map((entry) => entry.name)
        .sort();
      for (const snippet of snippets) paths.push(`${topic}/${slug}/${snippet}`);
    }
    required.set(topic, paths);
  }
  if (isFile(join(root, 'sources', 'README.md'))) required.set('sources', ['sources/README.md']);
  return required;
}

/**
 * Returns the problems with the skills in root/skills as strings: a skill that is missing for a topic or the catalogue,
 * front matter that is wrong, a link that names no file, and an article or snippet that the skill doesn't link. Throws
 * when a file can't be read.
 */
export function checkSkills(root) {
  const problems = [];
  const required = requiredLinks(root);
  const skillsFolder = join(root, 'skills');
  const folders = isFolder(skillsFolder)
    ? readdirSync(skillsFolder, { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
    : [];
  if (required.size === 0 && folders.length === 0) {
    return ["no skills, and no article or catalogue that needs one: is this the handbook's root?"];
  }
  const names = [...new Set([...folders, ...required.keys()])].sort();
  for (const name of names) {
    const file = `skills/${name}/SKILL.md`;
    const path = join(skillsFolder, name, 'SKILL.md');
    const needed = required.get(name) ?? [];
    if (!isFile(path)) {
      problems.push(
        needed.length > 0 ? `${file}: missing, and ${needed[0]} needs a skill that links it` : `${file}: missing`,
      );
      continue;
    }
    const text = readFileSync(path, 'utf8');
    try {
      const skill = readSkill(text);
      if (skill.name !== name) problems.push(`${file}: front matter names ${skill.name}, not ${name}`);
    } catch (error) {
      problems.push(`${file}: ${error.message}`);
    }
    const linked = new Set();
    for (const link of skillLinks(text)) {
      const target = link.path.startsWith('/') ? resolve(root, link.path.slice(1)) : resolve(dirname(path), link.path);
      const inRoot = relative(root, target).split(sep).join('/');
      if (inRoot.startsWith('..') || !isFile(target)) {
        problems.push(`${file}:${link.line}: link to a missing article or snippet: ${link.target}`);
      } else {
        linked.add(inRoot);
      }
    }
    for (const requiredPath of needed) {
      if (!linked.has(requiredPath)) problems.push(`${file}: doesn't link ${requiredPath}`);
    }
  }
  return problems;
}

// Returns the count and the noun, which is plural unless the count is one, such as "1 problem" or "2 problems".
function counted(count, noun) {
  return `${count} ${noun}${count === 1 ? '' : 's'}`;
}

/**
 * Checks the skills of the handbook at argv[0], or at the current folder, and returns the exit code: 0 for no problem,
 * 1 for a problem, 2 when an argument is wrong or a file can't be read.
 */
export function main(argv, log = console.log) {
  if (argv.length > 1) {
    log("check-skills: takes at most one argument, the handbook's root");
    return 2;
  }
  const root = resolve(argv[0] ?? '.');
  if (!isFolder(root)) {
    log(`check-skills: ${argv[0]} is not a folder`);
    return 2;
  }
  let problems;
  try {
    problems = checkSkills(root);
  } catch (error) {
    log(`check-skills: couldn't read the skills: ${error.message}`);
    return 2;
  }
  if (problems.length === 0) {
    log('Skills: every link names a file, and each article and snippet is linked');
    return 0;
  }
  for (const problem of problems) log(problem);
  log(`Skills: ${counted(problems.length, 'problem')}`);
  return 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main(process.argv.slice(2));
}
