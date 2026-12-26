# Contributing

Thank you for considering a contribution!

This document explains how to set up the project locally, run tests and linters, update documentation, and send changes via pull requests.

---

## Quick start ✅

Detailed setup instructions are available here:

<https://marcalexiei.github.io/contribute/setup-pnpm-nvm.html>

To install dependencies and verify your environment:

```shell
pnpm install
pnpm run validate
```

`pnpm install` also installs the Git hooks (see **Git hooks** below).

---

## Run tests 🧪

```shell
pnpm test
```

---

## Linting & formatting 🔧

- Run all linters and checks. The docs check reads `dist`, so build first:

```shell
pnpm run build
pnpm run lint
```

- Fix JS lint issues automatically:

```shell
pnpm run lint:js:fix
```

- Fix formatting:

```shell
pnpm run format
```

- Check that the published package resolves its types correctly, with `@arethetypeswrong/cli` over a `pnpm pack` tarball:

```shell
pnpm run build
pnpm run lint:publish
```

---

## Git hooks 🪝

[Lefthook](https://lefthook.dev) manages the hooks. The configuration is [`lefthook.yml`](./lefthook.yml).

| Hook         | What it runs                                              |
| ------------ | --------------------------------------------------------- |
| `pre-commit` | Prettier and ESLint over the staged files, fixes restaged |
| `pre-push`   | `pnpm run typecheck` and `pnpm test`                      |

To skip the hooks for one command, use Git's own flag (`git commit --no-verify`).
For personal overrides, create a `lefthook-local.yml`; it is git-ignored.

---

## Rule documentation

If you change a rule's behavior, update its file in `docs/rules/` and regenerate the headers and the README table:

```shell
pnpm run build:docs
```

---

## Commit rules & commit messages ✍️

We follow the commit rules described here:

<https://marcalexiei.github.io/contribute/commit-rules.html>

---

## Pull requests & workflow 🔁

- Fork the repository and create a branch with a descriptive name.
- Run `pnpm run validate`.
- Add a changeset with `pnpm changeset` when users are affected.
- Open a pull request against `main` and include a short description of the changes and the reasoning.

---

## Release 🚀

Releases are handled via Changesets. See the release guide for details:

<https://marcalexiei.github.io/contribute/release-changesets.html>

New versions are staged on npm. Nobody can install them until they are approved:

1. Merge the `chore: release` pull request. CI stages the new version on npm.
2. Approve it on npm (`npm stage approve <id>`, or the Staged Packages tab).
3. Run the Release Tags workflow by hand. It creates the tag and GitHub release, and comments on the released PRs and issues.

---

Thank you for helping improve the project — contributions are welcome!
