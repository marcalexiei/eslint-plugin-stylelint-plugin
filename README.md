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

[ESLint](https://eslint.org) plugin that finds mistakes in the source and in the tests of [Stylelint](https://stylelint.io) rules.\
It also works with [Oxlint](https://oxc.rs/docs/guide/usage/linter/js-plugins.html).

## Rules

<!-- begin auto-generated rules list -->

💼 Configurations enabled in.\
⚠️ Configurations set to warn in.\
✅ Set in the `recommended` configuration.\
🔧 Automatically fixable by the [`--fix` CLI option](https://eslint.org/docs/user-guide/command-line-interface#--fix).

| Name                                                                                 | Description                                                                    | 💼  | ⚠️  | 🔧  |
| :----------------------------------------------------------------------------------- | :----------------------------------------------------------------------------- | :-- | :-- | :-- |
| [no-case-sensitive-name-comparison](docs/rules/no-case-sensitive-name-comparison.md) | Disallow case-sensitive comparisons of property and at-rule names              | ✅  |     |     |
| [no-comment-loss-in-fix](docs/rules/no-comment-loss-in-fix.md)                       | Disallow fixes that remove the comments inside values, params and selectors    | ✅  |     |     |
| [no-comment-shift-in-report](docs/rules/no-comment-shift-in-report.md)               | Disallow reported positions that are shifted by the comments before them       | ✅  |     |     |
| [no-identical-tests](docs/rules/no-identical-tests.md)                               | Disallow identical test cases in `testRule()`                                  |     |     | 🔧  |
| [no-replace-in-fix](docs/rules/no-replace-in-fix.md)                                 | Disallow fixes that search the whole value, params or selector for the problem |     | ✅  |     |
| [no-stale-raws](docs/rules/no-stale-raws.md)                                         | Disallow reading a raw text without checking that it is still current          | ✅  |     |     |
| [no-untrimmed-value-comparison](docs/rules/no-untrimmed-value-comparison.md)         | Disallow comparing the value of a declaration without trimming it              | ✅  |     |     |
| [prefer-message-args](docs/rules/prefer-message-args.md)                             | Require message arguments to be passed to `report()` as `messageArgs`          | ✅  |     | 🔧  |
| [prefer-report-index](docs/rules/prefer-report-index.md)                             | Prefer `index` and `endIndex` over `word` in `report()` calls                  |     | ✅  |     |
| [require-comment-in-fix-tests](docs/rules/require-comment-in-fix-tests.md)           | Require a test which checks that the fix of a rule keeps the comments          |     |     |     |
| [require-primary-option-array](docs/rules/require-primary-option-array.md)           | Require `primaryOptionArray` when the primary option of a rule can be a list   | ✅  |     |     |
| [require-test-positions](docs/rules/require-test-positions.md)                       | Require the start and end positions of the problems expected by `testRule()`   |     |     |     |

<!-- end auto-generated rules list -->

## Installation

```shell
npm i --save-dev eslint eslint-plugin-stylelint-plugin
```

### ESLint

```ts
// eslint.config.js
import { defineConfig } from 'eslint/config';
import stylelintPlugin from 'eslint-plugin-stylelint-plugin';

export default defineConfig(stylelintPlugin.configs.recommended);
```

The `recommended` config checks all JavaScript and TypeScript files.\
The rules for `testRule()` are not part of it, and can be enabled for the same files:

```ts
export default defineConfig({
  files: ['**/*.{js,mjs,ts}'],
  extends: [stylelintPlugin.configs.recommended],
  rules: {
    'stylelint-plugin/no-identical-tests': 'error',
    'stylelint-plugin/require-comment-in-fix-tests': 'error',
    'stylelint-plugin/require-test-positions': 'error',
  },
});
```

### Oxlint

```ts
// oxlint.config.ts
import stylelintPlugin from 'eslint-plugin-stylelint-plugin';
import { defineConfig } from 'oxlint';

export default defineConfig({
  jsPlugins: ['eslint-plugin-stylelint-plugin'],
  rules: stylelintPlugin.configs.recommended.rules,
});
```
