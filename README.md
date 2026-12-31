# C64 Handbook

Guides, techniques, gotchas and verified snippets for programming the Commodore 64

[//]: # "Badges: to show the CI status, add this line below, with the repository's owner and name:"
[//]: # "[![CI](https://github.com/OWNER/REPO/actions/workflows/ci.yml/badge.svg)](https://github.com/OWNER/REPO/actions/workflows/ci.yml)"
[//]: # "Badges: to show the OpenSSF Scorecard, add this line below, with the repository's owner and name:"
[//]: # "[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/OWNER/REPO/badge)](https://scorecard.dev/viewer/?uri=github.com/OWNER/REPO)"
[//]: # "Badges: once the project is registered at bestpractices.dev, record its number as docs/best-practices-criteria.md says, then add the OpenSSF Best Practices badge that page shows."

This repository is public for transparency and doesn't take outside contributions, as [CONTRIBUTING.md](CONTRIBUTING.md) says.

## What It Covers

C64 Handbook is guides, techniques, gotchas, tools and teardowns of demos for programming the Commodore 64, for games, demos, applications, music and sound, graphics, sprites, I/O and speed. It is written for programmers who know 6502 assembly, and for the coding agents they work with. It holds snippets and references, never whole programs: each article sits beside its snippets, and every snippet is written for the handbook and verified in CI by assembling it with 64tass and running it headless on NCode C64, with `tools/verify-snippets.mjs`, as [ADR-1008](docs/decisions/1008-snippets-are-verified-on-ncode-c64-against-a-frame-or-a-cycle-count.md) records. [docs/designs/handbook.md](docs/designs/handbook.md) is the handbook's design, and links each decision record it builds on.

## Provenance

The handbook's text and code are written for it. A source is explained in the handbook's own words, linked and credited, also one that states no licence, such as Linus Åkesson's (lft's) write-ups and videos of his productions, and a production's technique is reproduced by a snippet written from scratch, never from the production's code. Nothing comes from a Commodore ROM image, listing or disassembly ([ADR-1004](docs/decisions/1004-the-handbooks-text-and-code-are-written-for-it.md)).

## Use It From Claude Code

The repository is a Claude Code plugin marketplace, `ncode-c64-handbook`, that lists one plugin, `c64-handbook`: a skill for each topic of the handbook that holds an article and one for its catalogue of sources, each saying when it applies and linking the topic's articles and verified snippets, which it never copies ([ADR-1009](docs/decisions/1009-the-handbook-is-a-claude-code-plugin-whose-skills-link-its-articles-and-never-copy-them.md)). [skills/](skills/README.md) lists them.

To use it yourself, in any repository, add the marketplace and install the plugin:

```sh
claude plugin marketplace add NCodeGroup/c64-handbook
claude plugin install c64-handbook@ncode-c64-handbook
```

`claude plugin install c64-handbook --marketplace NCodeGroup/c64-handbook` does both in one command.

To turn it on for everyone who works in a repository, such as C64 Tank Wars, add the marketplace and the plugin to that repository's `.claude/settings.json`:

```json
{
  "extraKnownMarketplaces": {
    "ncode-c64-handbook": {
      "source": { "source": "github", "repo": "NCodeGroup/c64-handbook" }
    }
  },
  "enabledPlugins": {
    "c64-handbook@ncode-c64-handbook": true
  }
}
```

Claude Code registers the marketplace once a person trusts the repository's folder, and each person installs the plugin for that repository once, with `claude plugin install c64-handbook@ncode-c64-handbook --scope project`. `claude plugin details c64-handbook` lists the skills. In a session, Claude loads a skill when its description matches the task, and `/c64-handbook:<skill>`, such as `/c64-handbook:raster`, loads it by name.

## Development

The quickest way to start is the dev container: open the repository in a GitHub Codespace, or in VS Code with the Dev Containers extension, and [.devcontainer/devcontainer.json](.devcontainer/devcontainer.json) installs PowerShell 7 and Node.js, so the commands below run as they are. [CONTRIBUTING.md](CONTRIBUTING.md) says what to install without it.

Run from the repository root in PowerShell 7.6 or later:

| Task | Command |
|---|---|
| Build | none |
| Test | `node --test tools/` |

## AI-Assisted Workflow

This repository is set up for plan-then-execute coding: Claude Opus plans each change into `PLAN.md`, a cheaper model executes it one verified step at a time, and any step that needs a decision goes back to Opus. [AGENTS.md](AGENTS.md) is the index of the instructions every agent follows.

Work in Claude Code or GitHub Copilot, and switch whenever you like: both have the same commands, and `PLAN.md` is the only state they share, so one can plan and the other execute. Each bills its own subscription.

| Tool | Plan | Execute | Re-plan one step | Review | Land, then finish |
|---|---|---|---|---|---|
| Claude Code | `/plan-feature <what to build>` (or `/plan-bugfix`, `/plan-refactor`, `/plan-tests`, …), or `/plan-issue #42` for an issue, then review `PLAN.md` | `/orchestrate-plan` | `/replan-step N` | `/review-plan-diff` | `/ship-plan`, then `/finish-plan` |
| Copilot Chat in VS Code | The Copilot Planner agent on Opus, or `/plan-feature` or `/plan-issue #42` | Run all steps with subagents, or Execute next step | Re-plan with the planner | Review the work | `/ship-plan`, then `/finish-plan` |
| Copilot CLI | `copilot --model claude-opus-5.5`, then `/plan-feature` or `/plan-issue #42` | `/model claude-sonnet-5.5`, then `/orchestrate-plan` | `/replan-step N` | `/review-plan-diff` | `/ship-plan`, then `/finish-plan` |

In Claude Code, plan in Accept edits mode and execute in Auto. For the rare plan that needs the deepest thinking, `/plan-fable <request>` plans on Fable, and `/orchestrate-plan` executes it as it does any plan; `/replan-fable N` re-plans a step on Fable once Opus re-planned it twice without success.

Each plan gets its own git worktree under `.claude/worktrees/`, in every tool, so several sessions can work on different plans at once.

The workflow files come from a Copier template, which owns them: never edit `.template/`, `.template-version`, `.githooks/commit-msg`, `.githooks/pre-push`, `.github/instructions/project-template.instructions.md`, `.copier-answers.yml`, `CLAUDE.md`, `.claude/rules/agents.md` or the commands, agents and skills the template generates. To change how agents work here, edit `AGENTS.md` or a file it lists. To pull in template improvements, run `.\.template\Update-Project.ps1`: it updates itself, replaces the template's files, merges template changes into the shared settings files, and never touches `AGENTS.md` or this README. To plan the update first, with a trial run, the project files that need changing and the checks, run `/plan-template-update`. The weekly `template-update` workflow opens an issue, labeled `template-update`, when a newer template version is out, and closes it once the project has updated; `/plan-issue` plans it.

## Project

- [CONTRIBUTING.md](CONTRIBUTING.md): how to set up, build, test and propose a change.
- [SECURITY.md](SECURITY.md): how to report a vulnerability privately.
- [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md), [GOVERNANCE.md](GOVERNANCE.md) and [ROADMAP.md](ROADMAP.md): how we work together, who decides, and where the project is going.
- [docs/architecture.md](docs/architecture.md) and [docs/assurance-case.md](docs/assurance-case.md): how the project is built, and why it meets its security requirements.
- [docs/decisions/](docs/decisions/README.md): the decisions behind the design, the project's and the template's.
- [docs/replies.md](docs/replies.md): the replies the maintainers post to people outside the project.
- `CHANGELOG.md`: in the Keep a Changelog format, what the product does until its first stable release, while `AGENTS.md`'s Landing section says `pre-release: untracked`, and what changed in each release from then on. The first plan creates it.
- [LICENSE.txt](LICENSE.txt): the MIT License, which covers the code; [License](#license) says which files are text under CC BY 4.0.

## License

C64 Handbook's code is licensed under the [MIT License](LICENSE.txt), and its text under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), whose [legal code](https://creativecommons.org/licenses/by/4.0/legalcode.en) holds its terms. A Markdown file in one of the handbook's topic folders is text under CC BY 4.0, apart from its fenced code blocks; every snippet, test and tool, every fenced code block and every other file in the repository is under MIT ([ADR-1003](docs/decisions/1003-code-is-mit-and-text-is-cc-by-4-0.md)). To reuse the text, credit it as: From C64 Handbook by NCode Group, https://github.com/NCodeGroup/c64-handbook, licensed under CC BY 4.0.
