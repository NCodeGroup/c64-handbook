# 1009. The handbook is a Claude Code plugin whose skills link its articles and never copy them

- **Status:** Accepted
- **Date:** 2026-12-17
- **Deciders:** Marcin Polewski
- **Amends:** 1007

## Context

A coding agent working on a C64 program in another repository, such as C64 Tank Wars, uses the handbook through
Claude Code skills ([#11](https://github.com/NCodeGroup/c64-handbook/issues/11),
[ADR-1000](1000-the-handbook-is-written-for-programmers-who-know-6502-assembly.md)).
[ADR-1001](1001-the-handbook-is-laid-out-by-topic-each-article-beside-its-snippets-and-tests.md) gives the handbook
a `skills/` folder at the root and leaves the shape of its files to #11.

Claude Code installs plugins from a marketplace, a repository with `.claude-plugin/marketplace.json` at its root
that lists each plugin and where its files are. A plugin's skills are `skills/<name>/SKILL.md` below the plugin's
root, each opening with YAML front matter whose `description` tells Claude when the skill applies. Claude Code
copies an installed plugin's folder into its cache and loads it from there, so a file outside that folder isn't
there for a skill to read. In a skill's text it replaces `${CLAUDE_SKILL_DIR}` with the folder the skill is in. A
plugin that sets no `version` is versioned by its commit. These are from Claude Code's plugin documentation, read on
2026-12-17.

CI verifies each snippet beside its article
([ADR-1008](1008-snippets-are-verified-on-ncode-c64-against-a-frame-or-a-cycle-count.md)); a copy of it elsewhere
is verified by nothing.

## Decision

The repository's root is a Claude Code plugin marketplace and the one plugin it lists, and each of its skills links
the handbook's articles and snippets and copies none of them.

- `.claude-plugin/marketplace.json` names the marketplace `ncode-c64-handbook` and lists one plugin,
  `c64-handbook`, whose source is the root, `./`, so the installed plugin holds every article and snippet a skill
  links. `.claude-plugin/plugin.json` gives the plugin the same name. Neither sets a `version`, so each commit to
  the default branch reaches the plugin's users.
- Each topic folder that holds an article has one skill, `skills/<topic>/SKILL.md`, and the catalogue of sources
  has one, `skills/sources/SKILL.md`; `skills/README.md` lists them. A skill's front matter holds `name`, its
  folder's name, and `description`, one line that says when it applies.
- A skill links, with relative Markdown links from its own folder, its topic's `README.md`, each of its articles,
  `<topic>/<slug>/README.md`, and each of their snippets, `<topic>/<slug>/<name>.asm`, each with a line that says
  what it covers. The sources skill links `sources/README.md`. A skill holds no article's text and no code.
- `tools/check-skills.mjs` runs in CI's `build-and-test` job. It fails on a link in a skill to a file that doesn't
  exist, on a skill whose front matter lacks `name` or `description` or names another folder, on a topic that
  holds an article and has no skill, and on a skill that doesn't link each of its topic's articles and snippets.
- This amends [ADR-1007](1007-each-story-adds-one-article-with-its-snippets-and-tests.md): a story that adds an
  article, or a snippet to one, also links it from its topic's skill, and the story that adds a topic's first
  article creates the topic's skill and its line in `skills/README.md`. Its pull request shows
  `node tools/check-skills.mjs` passing.

## Options considered

- The plugin in a folder of its own, such as `plugin/`. Rejected: Claude Code installs only the plugin's folder,
  so the articles and snippets outside it wouldn't be installed, and the skills would have to copy them.
- A skill for each article. Rejected: Claude chooses a skill by its description, and a topic's articles share the
  occasions they apply to; a skill per article multiplies descriptions that overlap.
- Skills that copy their articles' text and snippets. Rejected: a copy drifts from the article and from the
  verified snippet.
- Links through `${CLAUDE_PLUGIN_ROOT}`, the installed plugin's folder. Rejected: such a link opens nothing on
  GitHub, and `node .template/check-markdown.mjs` skips it.
- One plugin at the root, a skill for each topic that links its articles and snippets, checked in CI (chosen).

## Consequences

- A repository adds the handbook with `claude plugin marketplace add NCodeGroup/c64-handbook` and turns it on with
  `claude plugin install c64-handbook@ncode-c64-handbook`, as `README.md` says.
- A new article or snippet fails CI until its topic's skill links it, and a new topic until it has a skill.
- `claude plugin validate .` warns that the plugin sets no `version` and that the root's `CLAUDE.md` isn't loaded
  as a plugin's context; both are as intended.
- A skill's `description` is written by hand, and no check reads it: a story whose article widens what its topic
  covers rewrites it.

## References

- [#11](https://github.com/NCodeGroup/c64-handbook/issues/11), the handbook packaged as skills
- [Claude Code: Create a marketplace](https://code.claude.com/docs/en/plugins/create-marketplace)
- [Claude Code: Plugin loading reference](https://code.claude.com/docs/en/plugins/loading)
- [Claude Code: Skills](https://code.claude.com/docs/en/skills)
- [ADR-1000](1000-the-handbook-is-written-for-programmers-who-know-6502-assembly.md): The handbook is written for programmers who know 6502 assembly
- [ADR-1001](1001-the-handbook-is-laid-out-by-topic-each-article-beside-its-snippets-and-tests.md): The handbook is laid out by topic, each article beside its snippets and tests
- [ADR-1007](1007-each-story-adds-one-article-with-its-snippets-and-tests.md): Each story adds one article with its snippets and tests
- [ADR-1008](1008-snippets-are-verified-on-ncode-c64-against-a-frame-or-a-cycle-count.md): Snippets are verified on NCode C64 against a frame or a cycle count
