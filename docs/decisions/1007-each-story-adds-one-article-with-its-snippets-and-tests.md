# 1007. Each story adds one article with its snippets and tests

- **Status:** Accepted (amended by 1009)
- **Date:** 2026-12-16
- **Deciders:** Marcin Polewski

## Context

The project plans work as epics, stories and plan steps; a story is one plan, one worktree and one pull request, as
[ADR-0042](project-template/0042-work-is-planned-as-epics-stories-and-plan-steps-on-a-kanban-flow.md) says.

A plan is executed one step at a time, each step checked by a command, as
[ADR-0003](project-template/0003-agent-work-is-planned-on-a-frontier-model-and-executed-on-a-cheaper-one.md) says.

The verify tool of [#4](https://github.com/NCodeGroup/c64-handbook/issues/4) checks each snippet in CI against the
expectation its article commits beside it.

## Decision

One story holds one of these:

- an article with its snippets and their tests, in one topic folder, as
  [ADR-1001](1001-the-handbook-is-laid-out-by-topic-each-article-beside-its-snippets-and-tests.md) says;
- a teardown, which is an article in `teardowns/`;
- a change to the catalogue of sources;
- a tool, or a change to one;
- the skills.

A story's body, besides the What, Not in this issue and Depends on sections ADR-0042 gives it, names the article's
folder, `<topic>/<slug>/`, the chips and video standards its front matter will name, as
[ADR-1002](1002-each-articles-front-matter-states-its-chips-video-standard-cycles-and-verification.md) says, and the
sources it draws on, each an entry in the catalogue or added to it in the same story.

Its plan gives under its Facts each fact the article states, with its source and the date it was read, so the executor
adds no claim of its own. One step writes each snippet with its test, and its check runs the verify tool on it. One
step writes the article. The plan's changelog step comes last.

Its pull request shows the article with all four keys of its front matter and its `## Sources` section, as
[ADR-1004](1004-the-handbooks-text-and-code-are-written-for-it.md) says; each snippet with its test; the verify run
passing in CI on each VIC-II revision `chips` names; `node .template/check-markdown.mjs` passing; and the plan's
changelog entry in `changelog.d/`.

The handbook keeps example plans in `docs/plans/`, one file each, named for the article's slug, such as
`docs/plans/stable-raster-interrupt.md`: a copy of the story's `PLAN.md` that the story's own plan commits, so later
stories are planned the same way. Only an example plan is kept there; every plan's snapshot is on its issue.

## Options considered

- Several articles in one story. Rejected: the pull request grows past what a reviewer reads in one sitting, and one
  failing snippet holds back the rest.
- An article first and its snippet in a later story. Rejected: the article's claims would land unverified.
- One article with its snippets and tests per story (chosen).

## Consequences

- A topic grows by one pull request for each article.
- A story that needs a decision no record makes is blocked by a story that records it, as ADR-0042's decision 4 says.

## References

- [#3](https://github.com/NCodeGroup/c64-handbook/issues/3), the story that records the handbook's design
- [#4](https://github.com/NCodeGroup/c64-handbook/issues/4)
- [#5](https://github.com/NCodeGroup/c64-handbook/issues/5)
- [#6](https://github.com/NCodeGroup/c64-handbook/issues/6)
- [#11](https://github.com/NCodeGroup/c64-handbook/issues/11)
- [ADR-0003](project-template/0003-agent-work-is-planned-on-a-frontier-model-and-executed-on-a-cheaper-one.md): Agent work is planned on a frontier model and executed step by step on a cheaper one
- [ADR-0042](project-template/0042-work-is-planned-as-epics-stories-and-plan-steps-on-a-kanban-flow.md): Work is planned as epics, stories and plan steps, on a Kanban flow
- [ADR-1001](1001-the-handbook-is-laid-out-by-topic-each-article-beside-its-snippets-and-tests.md): The handbook is laid out by topic, each article beside its snippets and tests
- [ADR-1002](1002-each-articles-front-matter-states-its-chips-video-standard-cycles-and-verification.md): Each article's front matter states its chips, video standard, cycles and verification
- [ADR-1004](1004-the-handbooks-text-and-code-are-written-for-it.md): The handbook's text and code are written for it
