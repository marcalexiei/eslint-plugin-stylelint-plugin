import type { ESLint, Linter, Rule } from 'eslint';

import { PLUGIN_NAME, PLUGIN_VERSION } from './meta.js';
import { noCommentLossInFix } from './rules/no-comment-loss-in-fix.js';
import { preferMessageArgs } from './rules/prefer-message-args.js';
import { preferReportIndex } from './rules/prefer-report-index.js';
import { requireTestPositions } from './rules/require-test-positions.js';
import { createPluginConfig, indexRulesByName } from './utils/create-plugin-config.js';
import type { CompatibleConfig, CompatiblePlugin } from './utils/create-plugin-config.js';

const eslintPluginStylelintPlugin = {
  meta: {
    name: PLUGIN_NAME,
    version: PLUGIN_VERSION,
  },
  rules: indexRulesByName([
    noCommentLossInFix,
    preferMessageArgs,
    preferReportIndex,
    requireTestPositions,
  ]) as unknown as Record<string, Rule.RuleModule>,
} satisfies ESLint.Plugin as CompatiblePlugin;

// The configs register this same object, so users can register it under the same name.
const plugin = {
  ...eslintPluginStylelintPlugin,
  configs: {} as Record<'recommended', CompatibleConfig>,
} satisfies ESLint.Plugin;

plugin.configs.recommended = createPluginConfig(plugin, {
  namespace: 'stylelint-plugin',
  name: 'recommended',
  rules: {
    'stylelint-plugin/no-comment-loss-in-fix': 'error',
    'stylelint-plugin/prefer-message-args': 'error',
    'stylelint-plugin/prefer-report-index': 'warn',
  } satisfies Linter.RulesRecord,
}) satisfies Linter.Config;

export default plugin;
