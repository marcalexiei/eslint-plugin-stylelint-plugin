# eslint-plugin-stylelint-plugin

ESLint plugin for writing [Stylelint](https://stylelint.io) rules: it finds mistakes in the source of a rule, and in its tests.

It does not lint CSS, and it does not run Stylelint.

## Installation

```shell
npm install --save-dev eslint eslint-plugin-stylelint-plugin
```

## Usage

```js
// eslint.config.js
import { defineConfig } from 'eslint/config';
import stylelintPlugin from 'eslint-plugin-stylelint-plugin';

export default defineConfig(
  {
    files: ['src/rules/**/*.js'],
    extends: [stylelintPlugin.configs.recommended],
  },
  {
    files: ['**/*.test.js'],
    plugins: { 'stylelint-plugin': stylelintPlugin },
    rules: { 'stylelint-plugin/require-test-positions': 'error' },
  },
);
```

## Rules

<!-- begin auto-generated rules list -->

💼 Configurations enabled in.\
⚠️ Configurations set to warn in.\
✅ Set in the `recommended` configuration.\
🔧 Automatically fixable by the [`--fix` CLI option](https://eslint.org/docs/user-guide/command-line-interface#--fix).

| Name                                                           | Description                                                                  | 💼  | ⚠️  | 🔧  |
| :------------------------------------------------------------- | :--------------------------------------------------------------------------- | :-- | :-- | :-- |
| [no-comment-loss-in-fix](docs/rules/no-comment-loss-in-fix.md) | Disallow fixes that remove the comments inside values, params and selectors  | ✅  |     |     |
| [prefer-message-args](docs/rules/prefer-message-args.md)       | Require message arguments to be passed to `report()` as `messageArgs`        | ✅  |     | 🔧  |
| [prefer-report-index](docs/rules/prefer-report-index.md)       | Prefer `index` and `endIndex` over `word` in `report()` calls                |     | ✅  |     |
| [require-test-positions](docs/rules/require-test-positions.md) | Require the start and end positions of the problems expected by `testRule()` |     |     |     |

<!-- end auto-generated rules list -->
