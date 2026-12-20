# 1003. Code is MIT and text is CC BY 4.0

- **Status:** Accepted
- **Date:** 2026-12-16
- **Deciders:** Marcin Polewski

## Context

[`LICENSE.txt`](../../LICENSE.txt) grants the MIT License, copyright NCode Group.

The MIT License is written for software: its notice must be included "in all copies or substantial portions of the
Software".

Creative Commons recommends against its licences for software, since they have no terms about distributing source code
or about patents, as [the Creative Commons FAQ](https://creativecommons.org/faq/) says in answer to "Can I apply a
Creative Commons license to software?".

CC BY 4.0 lets anyone share and adapt the material for any purpose, even commercially, as long as they give appropriate
credit, link to the licence and say whether they changed it, as
[the licence's deed](https://creativecommons.org/licenses/by/4.0/) says.

A reader who copies a snippet into a game wants a software licence's short terms; one who adapts an explanation into a
tutorial wants a licence written for text.

## Decision

Code is MIT, as [`LICENSE.txt`](../../LICENSE.txt) grants, and text is CC BY 4.0, told apart by where a file is.

- Code is MIT: every snippet, test, tool and script, and every fenced code block in any Markdown file, an article's
  included.
- Text is CC BY 4.0: every Markdown file in the eleven topic folders that
  [ADR-1001](1001-the-handbook-is-laid-out-by-topic-each-article-beside-its-snippets-and-tests.md) names, apart from
  its fenced code blocks.
- Every other file, such as `README.md`, `docs/`, the decision records, `tools/` and the files from the project
  template, is MIT, as [`LICENSE.txt`](../../LICENSE.txt) grants.

So a reader tells which licence covers a file by where it is: a Markdown file in a topic folder is text under CC BY 4.0
outside its fenced code blocks, and everything else is under MIT. `README.md`'s License section says so, and each topic
folder's `README.md` says so in one line.

Each snippet file starts with the two comment lines `; Copyright © NCode Group` and
`; SPDX-License-Identifier: MIT`, the form `.template/Test-FileHeaders.ps1` checks in the file kinds it reads.

The repository holds no copy of CC BY 4.0's legal code; `README.md` links it at
[the legal code](https://creativecommons.org/licenses/by/4.0/legalcode.en).

A reader who reuses the text credits it as:

`From C64 Handbook by NCode Group, https://github.com/NCodeGroup/c64-handbook, licensed under CC BY 4.0.`

## Options considered

- MIT for everything. Rejected: its terms speak of software, and a reader who quotes a paragraph would have to copy the
  whole notice.
- CC BY 4.0 for everything. Rejected: Creative Commons recommends against it for software.
- CC BY-SA 4.0 for the text. Rejected: share-alike binds every tutorial or manual that adapts an explanation to the same
  licence, and the handbook wants its explanations reused freely, with credit.
- CC0 for the text. Rejected: it asks for no credit, and the handbook credits its own sources and asks the same of its
  readers.
- A licence marker in each Markdown file. Rejected: an article's front matter holds four keys, and the rule by place
  needs no marker.
- MIT for code and CC BY 4.0 for text, told apart by place (chosen).

## Consequences

- Reusing a snippet keeps MIT's notice; reusing text keeps the credit line.
- `.template/Test-FileHeaders.ps1` reads no `.asm` file, so no check enforces a snippet's two header lines until one is
  added.

## References

- [#3](https://github.com/NCodeGroup/c64-handbook/issues/3), the story that records the handbook's design
- [`LICENSE.txt`](../../LICENSE.txt)
- [the licence's deed](https://creativecommons.org/licenses/by/4.0/)
- [the legal code](https://creativecommons.org/licenses/by/4.0/legalcode.en)
- [the Creative Commons FAQ](https://creativecommons.org/faq/)
- [ADR-1001](1001-the-handbook-is-laid-out-by-topic-each-article-beside-its-snippets-and-tests.md): The handbook is laid out by topic, each article beside its snippets and tests
