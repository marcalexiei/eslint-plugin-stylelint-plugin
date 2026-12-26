import type { ESLint, Linter } from 'eslint';

import { PLUGIN_NAME } from '../meta.js';

export function createRecommendedConfig(plugin: ESLint.Plugin): Linter.Config {
  return {
    name: `${PLUGIN_NAME}/recommended`,
    plugins: {
      'stylelint-plugin': plugin,
    },
    rules: {
      'stylelint-plugin/no-comment-loss-in-fix': 'error',
      'stylelint-plugin/prefer-message-args': 'error',
      'stylelint-plugin/prefer-report-index': 'warn',
    },
  };
}
