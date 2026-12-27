# AGENTS.md

Instructions for any coding agent working in this repo.
`CLAUDE.md` and `.claude` are symlinks to this file and to `.agents/`, so tools that look for their own paths read the same content.

## Repository overview

`eslint-plugin-stylelint-plugin` lints the source and the tests of [Stylelint](https://stylelint.io) rules.
It does not lint CSS, and it never imports Stylelint.

Setup and conventions follow [eslint-zod](https://github.com/marcalexiei/eslint-zod), reduced to a single package.
When a convention is missing here, look there first.

## Common commands

```bash
pnpm build          # tsdown, ESM only, to dist/
pnpm test           # run the test suite
pnpm test:coverage  # run it with coverage + thresholds
pnpm typecheck      # tsc, TypeScript 7.1
pnpm lint           # lint:js + lint:docs + lint:knip (lint:docs needs a build first)
pnpm lint:publish   # attw over the packed tarball (needs a build first)
pnpm format         # prettier --write
pnpm build:docs     # rebuild the plugin + regenerate rule docs
pnpm validate       # format, build, every lint, test and typecheck
```

## Architecture

- `src/index.ts` registers the rules with `indexRulesByName([...])` and builds the `recommended` config with `createPluginConfig`.
- `src/meta.ts` reads the name and version from `package.json`, and exports `createPluginRule`, which adds the docs URL to a rule.
- `src/rules/<rule-name>.ts` holds one rule, with its spec beside it.
- `src/utils/stylelint-report.ts` finds the calls of `stylelint.utils.report()`: `result` and `ruleName` tell them from other `report()`s.
- `src/utils/stylelint-fix.ts` tells whether a node is inside a fix.
- `src/utils/postcss-node.ts` tells which PostCSS node a variable holds, and whether its raw text is read.
- `src/utils/stylelint-test.ts` finds the calls of `testRule()` and their cases.
- `src/utils/ast.ts` holds the generic AST and scope helpers. Lookup misses return `null`, not `undefined`.

### Linter independence

`eslint` is an optional peer, so the plugin must load, and type-check, without it (the oxlint-only install).
Published code imports one typescript-eslint package: `@typescript-eslint/types`, for the AST types and `AST_NODE_TYPES`.
A `no-restricted-imports` entry in `eslint.config.js` enforces this.

`src/utils/rule-types.ts` declares the slice of the rule API the rules read, as structural types:

- **Add a member only when a rule needs it.** Each one is a claim that every supported linter provides it.
- **Declare members as properties, not methods.** Methods are compared bivariantly, which would hide a signature that does not match the linter's.

No rule has options yet, so `schema` and `defaultOptions` are typed as empty.
For the first one that does, port `json-schema.ts` and the options merge of `create-rule-creator.ts` from eslint-zod.

### Supported versions

- ESLint: only versions where flat config is the default (9 and later). Do not add eslintrc configs.
- Stylelint: an optional peer whose range keeps the rules away from versions without the API they recommend.
  The minimum is 16.8.2, the first version that recommends the `fix` callback of `report()`.
  Raise it when a rule needs a newer API, and add the next major once the rules are checked against it.

### TypeScript resolution

**Two TypeScript versions are installed**, as typescript-eslint does in its own repo:

- `@typescript/native` is TypeScript 7.1. It provides `tsc`, ESLint reads types from it, and tsdown builds the declarations with it.
- `typescript` is TypeScript 6, through `@typescript/typescript6`, whose binary is `tsc6`. typescript-eslint requires it as a peer.

`eslint.config.js` sets `projectService` with typescript-eslint's experimental `tsgo` backend.
A file `tsconfig.json` does not include is a parsing error, and a dotfile needs an explicit entry there.

## Quality expectations

- Add or update specs to cover the new or modified behavior.
  The thresholds in `vitest.config.ts` are no-regression floors: add the missing specs, never lower a threshold.
- Update the rule docs when a rule's behavior changes, then run `pnpm build:docs`.
- Keep the README short: details belong in the rule docs.
- Update this file when architecture, utilities, or conventions change.
- Add a changeset for every user-facing change.

A rule must earn its place: back it with a bug it would have caught, in Stylelint core or in a published plugin.

## Code style

Comments are short: one line where one line does, for a non-obvious decision. Do not restate what the code says.

When a comment does need a second line, break it at a full stop where you can, otherwise at a comma, colon, semicolon or dash.
The same applies to prose in Markdown.

## Ecosystem conventions

For questions about ESLint plugin conventions rather than about this codebase, such as how a rule should be named, follow what typescript-eslint does.

## Changesets

Create `.changeset/<adjective-noun-verb>.md` (three hyphenated random words):

```md
---
'eslint-plugin-stylelint-plugin': minor
---

feat: <summary of the change>
```

- `major` for a breaking change, `minor` for a new rule or option, `patch` for a fix.
- The summary is a conventional-commits title, as `pnpm lint:changesets` checks, plus at most one short sentence.

## Releasing

Releases use npm staged publishing (`stagedPublishing` in `.changeset/config.json`).
A new version cannot be installed until a maintainer approves it on npm.

- `release.yml` runs on every push to `main`. It opens the `chore: release` PR. After that PR merges, it builds the package and stages it on npm.
- `release-tags.yml` runs by hand, after the approval. It creates the tag and the GitHub release, then comments on the released PRs and issues.

Both need the `release-npm` environment with `RELEASE_HELPER_APP_ID` and `RELEASE_HELPER_PRIVATE_KEY`,
and a trusted publisher on npm that allows only `npm stage publish`, from `release.yml`.

## Adding a new rule

Follow the **`add-rule` skill** (`.agents/skills/add-rule/SKILL.md`).

### Rule doc layout

Every `docs/rules/<rule-name>.md` follows the same section order after the auto-generated header:

1. `## Rule Details` — what the rule does and any analysis limits
2. `## Why?` — optional motivation
3. `## Options` — only for rules with options
4. `## Examples` — `### ❌ Invalid` then `### ✅ Valid`
5. Optional rule-specific sections — `## Autofix Behavior`, `## Limitations`, `## Conflict with …`
6. `## When Not To Use It` — optional
7. `## Further Reading`

## Git hooks

[Lefthook](https://lefthook.dev) (`lefthook.yml`), installed by the `prepare` script on `pnpm install`.
`pre-commit` runs Prettier and ESLint over the staged files and restages the fixes; `pre-push` runs `typecheck` and `test`.
The checks that need a current `dist` stay in CI.
