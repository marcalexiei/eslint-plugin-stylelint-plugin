# eslint-plugin-stylelint-plugin

[![CI Status][CIBadge]][CIURL]
[![Code style: prettier][CodeStyleBadge]][CodeStyleURL]
[![Lint: eslint][lintBadge]][lintURL]
[![Open on npmx][npmVersionBadge]][npmVersionURL]
[![Open issue tracker][issuesBadge]][issuesURL]

[CIBadge]: https://img.shields.io/github/actions/workflow/status/marcalexiei/eslint-plugin-stylelint-plugin/ci.yml?style=for-the-badge&logo=github&event=push&label=CI
[CIURL]: https://github.com/marcalexiei/eslint-plugin-stylelint-plugin/actions/workflows/ci.yml
[CodeStyleBadge]: https://img.shields.io/badge/code_style-prettier-ff69b4.svg?style=for-the-badge&logo=prettier
[CodeStyleURL]: https://prettier.io
[npmVersionBadge]: https://img.shields.io/npm/v/eslint-plugin-stylelint-plugin.svg?style=for-the-badge&logo=npm
[npmVersionURL]: https://npmx.dev/package/eslint-plugin-stylelint-plugin
[lintBadge]: https://img.shields.io/badge/lint-eslint-3A33D1?logo=eslint&style=for-the-badge
[lintURL]: https://eslint.org
[issuesBadge]: https://img.shields.io/github/issues/marcalexiei/eslint-plugin-stylelint-plugin.svg?style=for-the-badge
[issuesURL]: https://github.com/marcalexiei/eslint-plugin-stylelint-plugin/issues

[ESLint](https://eslint.org) plugin that adds custom linting rules to enforce best practices when writing [Stylelint](https://stylelint.io) rules.\
It finds mistakes in the source of a rule and in its tests. It does not lint CSS, and it does not run Stylelint.

It can also work with [Oxlint](https://oxc.rs/docs/guide/usage/linter.html)!\
Find out more about [Oxlint's `jsPlugins`](https://oxc.rs/docs/guide/usage/linter/js-plugins.html).

## Rules

<!-- begin auto-generated rules list -->

💼 Configurations enabled in.\
⚠️ Configurations set to warn in.\
✅ Set in the `recommended` configuration.\
🔧 Automatically fixable by the [`--fix` CLI option](https://eslint.org/docs/user-guide/command-line-interface#--fix).

| Name                                                                                 | Description                                                                  | 💼  | ⚠️  | 🔧  |
| :----------------------------------------------------------------------------------- | :--------------------------------------------------------------------------- | :-- | :-- | :-- |
| [no-case-sensitive-name-comparison](docs/rules/no-case-sensitive-name-comparison.md) | Disallow case-sensitive comparisons of property and at-rule names            | ✅  |     |     |
| [no-comment-loss-in-fix](docs/rules/no-comment-loss-in-fix.md)                       | Disallow fixes that remove the comments inside values, params and selectors  | ✅  |     |     |
| [no-comment-shift-in-report](docs/rules/no-comment-shift-in-report.md)               | Disallow reported positions that are shifted by the comments before them     | ✅  |     |     |
| [no-identical-tests](docs/rules/no-identical-tests.md)                               | Disallow identical test cases in `testRule()`                                |     |     | 🔧  |
| [prefer-message-args](docs/rules/prefer-message-args.md)                             | Require message arguments to be passed to `report()` as `messageArgs`        | ✅  |     | 🔧  |
| [prefer-report-index](docs/rules/prefer-report-index.md)                             | Prefer `index` and `endIndex` over `word` in `report()` calls                |     | ✅  |     |
| [require-test-positions](docs/rules/require-test-positions.md)                       | Require the start and end positions of the problems expected by `testRule()` |     |     |     |

<!-- end auto-generated rules list -->

## Installation

### ESLint

Install `eslint` and `eslint-plugin-stylelint-plugin` using your preferred package manager:

```shell
npm i --save-dev eslint eslint-plugin-stylelint-plugin
```

```shell
yarn add --dev eslint eslint-plugin-stylelint-plugin
```

```shell
pnpm add --save-dev eslint eslint-plugin-stylelint-plugin
```

#### ESLint Configuration

Only [flat config](https://eslint.org/docs/latest/use/configure/configuration-files) is supported.

1. Import the plugin

   ```ts
   import eslintPluginStylelintPlugin from 'eslint-plugin-stylelint-plugin';
   ```

2. Add `recommended` config to your ESLint setup

   ```ts
   eslintPluginStylelintPlugin.configs.recommended,
   ```

3. Optionally, turn on `no-identical-tests` and `require-test-positions` for the tests

Here's a minimal example:

```ts
// eslint.config.js
import { defineConfig } from 'eslint/config';
import eslintPluginStylelintPlugin from 'eslint-plugin-stylelint-plugin';

export default defineConfig(eslintPluginStylelintPlugin.configs.recommended, {
  files: ['**/*.test.js'],
  rules: {
    'stylelint-plugin/no-identical-tests': 'error',
    'stylelint-plugin/require-test-positions': 'error',
  },
});
```

### Oxlint

Install `oxlint` and `eslint-plugin-stylelint-plugin` using your preferred package manager:

```shell
npm i --save-dev oxlint eslint-plugin-stylelint-plugin
```

```shell
yarn add --dev oxlint eslint-plugin-stylelint-plugin
```

```shell
pnpm add --save-dev oxlint eslint-plugin-stylelint-plugin
```

#### Oxlint Configuration

1. Import the plugin

   ```ts
   import eslintPluginStylelintPlugin from 'eslint-plugin-stylelint-plugin';
   ```

2. Add `eslint-plugin-stylelint-plugin` to the `jsPlugins` key

   ```ts
   {
     jsPlugins: ['eslint-plugin-stylelint-plugin'],
     // ...
   }
   ```

3. Add `eslintPluginStylelintPlugin.configs.recommended.rules` to your Oxlint config.\
   Alternatively you can specify the rules manually

Here's a minimal example:

```ts
// oxlint.config.ts
import eslintPluginStylelintPlugin from 'eslint-plugin-stylelint-plugin';
import { defineConfig } from 'oxlint';

export default defineConfig({
  jsPlugins: ['eslint-plugin-stylelint-plugin'],
  rules: {
    ...eslintPluginStylelintPlugin.configs.recommended.rules,
  },
});
```

## Peer dependencies

`eslint`, `oxlint` and `stylelint` are all optional peer dependencies.
A project runs one of the two linters, so the plugin cannot require either;
and the plugin analyzes Stylelint rules without importing Stylelint at runtime.

The `stylelint` range covers the versions whose `report()` API the rules rely on:
16.8.2 is the first one that recommends the `fix` callback.
