import type { ESLint, Linter } from 'eslint';

import { createRecommendedConfig } from './configs/recommended.js';
import { PLUGIN_NAME, PLUGIN_VERSION } from './meta.js';
import { noCommentLossInFix } from './rules/no-comment-loss-in-fix.js';
import { preferMessageArgs } from './rules/prefer-message-args.js';
import { preferReportIndex } from './rules/prefer-report-index.js';
import { requireTestPositions } from './rules/require-test-positions.js';

const eslintPluginStylelintPlugin = {
  meta: {
    name: PLUGIN_NAME,
    version: PLUGIN_VERSION,
    namespace: 'stylelint-plugin',
  },
  configs: {} as { recommended: Linter.Config },
  rules: {
    'no-comment-loss-in-fix': noCommentLossInFix,
    'prefer-message-args': preferMessageArgs,
    'prefer-report-index': preferReportIndex,
    'require-test-positions': requireTestPositions,
  },
} satisfies ESLint.Plugin;

eslintPluginStylelintPlugin.configs.recommended = createRecommendedConfig(
  eslintPluginStylelintPlugin,
);

export { eslintPluginStylelintPlugin };
