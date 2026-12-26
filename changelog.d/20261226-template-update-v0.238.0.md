### Security

- The NCode Review pin of a pull request loads before the pull request merges: the `Code review pin` job of `.github/workflows/code-review-pin.yml` loads the NCode Review release the pull request pins, so a release whose action file doesn't load can't merge itself ([ADR-0944](docs/decisions/project-template/0944-a-pin-update-of-ncode-review-loads-the-release-before-it-merges.md))
