# 1002. Each article's front matter states its chips, video standard, cycles and verification

- **Status:** Accepted
- **Date:** 2026-12-16
- **Deciders:** Marcin Polewski

## Context

The VIC-II came in revisions that differ: the PAL 6569 and 8565 draw 312 lines of 63 cycles; the NTSC 6567R8 and 8562
draw 263 lines of 65 cycles; the old NTSC 6567R56A draws 262 lines of 64 cycles; the 8565 and 8562 show grey dots where
the others don't. NCode C64's page
[vic-ii-models.md](https://github.com/NCodeGroup/c64/blob/HEAD/docs/references/vic-ii-models.md) describes them.

The SID came as the 6581 and the 8580, which differ in their filters and combined waveforms. NCode C64's page
[sid-6581-8580.md](https://github.com/NCodeGroup/c64/blob/HEAD/docs/references/sid-6581-8580.md) describes them.

A technique that is stable to the cycle on one revision can fail on another, so a reader, and the verify tool of
[#4](https://github.com/NCodeGroup/c64-handbook/issues/4), need to know which revisions an article claims.

GitHub shows a Markdown file's YAML front matter as a table at the top of the page, as
[a GitHub Blog post](https://github.blog/news-insights/product-news/viewing-yaml-metadata-in-your-documents/)
explains.

## Decision

An article's `README.md` opens with YAML front matter between two lines of `---`, holding these four keys in this order
and no other: `chips`, `video`, `cycles` and `verified`. The article's title is its `# ` heading, not a key.

- `chips` lists the part number of each chip whose behaviour the article's claims depend on, named as NCode C64's
  reference pages name them: the CPU `6510`, the CIA `6526`, the VIC-II revisions `6569`, `6567R8`, `6567R56A`, `8565`
  and `8562`, and the SID revisions `6581` and `8580`. For the VIC-II and the SID it lists each revision the claims hold
  on.
- `video` lists `PAL`, `NTSC` or both: the video standards the claims hold on.
- `cycles` maps a name the article's text uses, in kebab case, to a whole number of CPU cycles, one entry for each cycle
  count the article claims, such as `raster-line-pal: 63`; it is `{}` when the article claims none.
- `verified` lists what verified the claims: `ncode-c64` when the article's snippets pass their tests on NCode C64 in
  CI, through the tool of [#4](https://github.com/NCodeGroup/c64-handbook/issues/4);
  `hardware: <machine and chips>, <yyyy-MM-dd>` when a person ran them on a real C64, such as
  `hardware: C64C with 8565 and 8580, 2027-01-10`; and `sources` for an article with no snippet, such as a hardware
  reference page of register addresses, whose claims are checked against the sources it credits. An article with a
  snippet always lists `ncode-c64`.

An example:

```yaml
---
chips: [6510, 6569, 8565]
video: [PAL]
cycles:
  raster-line-pal: 63
verified: [ncode-c64]
---
```

## Options considered

- The facts in the article's prose only. Rejected: no tool can read them, and a reader can miss them.
- A metadata file beside the article, such as `article.json`. Rejected: it drifts from the article, and GitHub doesn't
  show it with the article.
- Front matter with free keys. Rejected: the verify tool reads `chips` to choose the revisions to run on, and free keys
  can't be checked.
- Four fixed keys (chosen).

## Consequences

- The verify tool of [#4](https://github.com/NCodeGroup/c64-handbook/issues/4) runs each snippet on each VIC-II
  revision `chips` names and fails on a revision its pinned NCode C64 refuses, so no article claims a revision nothing
  verified.
- A key added later is a record that amends this one.

## References

- [#3](https://github.com/NCodeGroup/c64-handbook/issues/3), the story that records the handbook's design
- [#4](https://github.com/NCodeGroup/c64-handbook/issues/4), the verify tool
- [#6](https://github.com/NCodeGroup/c64-handbook/issues/6), the first article
- [ADR-1001](1001-the-handbook-is-laid-out-by-topic-each-article-beside-its-snippets-and-tests.md): The handbook is laid out by topic, each article beside its snippets and tests
