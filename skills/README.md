# Skills

C64 Handbook as Claude Code skills: one for each topic that holds an article, and one for the catalogue of sources. Each says when it applies and links its topic's articles and verified snippets, and copies none of them ([ADR-1009](../docs/decisions/1009-the-handbook-is-a-claude-code-plugin-whose-skills-link-its-articles-and-never-copy-them.md)). The repository is the Claude Code plugin marketplace `ncode-c64-handbook`, and these skills are its plugin, `c64-handbook`; the [README](../README.md) says how a repository adds it.

- [raster](raster/SKILL.md): raster interrupts and timing to the cycle.
- [sprites](sprites/SKILL.md): sprites, and multiplexing more than eight.
- [gotchas](gotchas/SKILL.md): the pitfalls that catch a programmer new to the machine.
- [teardowns](teardowns/SKILL.md): how productions, such as demos, do what they do.
- [sources](sources/SKILL.md): the catalogue of the sources the handbook draws on.

A skill is `skills/<topic>/SKILL.md`. Its front matter holds `name`, its folder's name, and `description`, one line that says when it applies. It links its topic's `README.md`, each article and each snippet, with relative links from its own folder and a line for each that says what it covers. `node tools/check-skills.mjs` fails on a link to a file that doesn't exist, on a topic that holds an article and has no skill, and on an article or snippet its topic's skill doesn't link.

The Markdown text in this folder is under CC BY 4.0, and every fenced code block under MIT ([ADR-1003](../docs/decisions/1003-code-is-mit-and-text-is-cc-by-4-0.md)).
