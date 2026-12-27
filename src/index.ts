import type { ESLint, Linter, Rule } from 'eslint';

import { PLUGIN_NAME, PLUGIN_VERSION } from './meta.js';
import { noCaseSensitiveNameComparison } from './rules/no-case-sensitive-name-comparison.js';
import { noCommentLossInFix } from './rules/no-comment-loss-in-fix.js';
import { noCommentShiftInReport } from './rules/no-comment-shift-in-report.js';
import { noIdenticalTests } from './rules/no-identical-tests.js';
import { noReplaceInFix } from './rules/no-replace-in-fix.js';
import { noStaleRaws } from './rules/no-stale-raws.js';
import { noUntrimmedValueComparison } from './rules/no-untrimmed-value-comparison.js';
import { preferMessageArgs } from './rules/prefer-message-args.js';
import { preferReportIndex } from './rules/prefer-report-index.js';
import { requireCommentInFixTests } from './rules/require-comment-in-fix-tests.js';
import { requirePrimaryOptionArray } from './rules/require-primary-option-array.js';
import { requireTestPositions } from './rules/require-test-positions.js';
import { createPluginConfig, indexRulesByName } from './utils/create-plugin-config.js';
import type { CompatibleConfig, CompatiblePlugin } from './utils/create-plugin-config.js';

const eslintPluginStylelintPlugin = {
  meta: {
    name: PLUGIN_NAME,
    version: PLUGIN_VERSION,
  },
  rules: indexRulesByName([
    noCaseSensitiveNameComparison,
    noCommentLossInFix,
    noCommentShiftInReport,
    noIdenticalTests,
    noReplaceInFix,
    noStaleRaws,
    noUntrimmedValueComparison,
    preferMessageArgs,
    preferReportIndex,
    requireCommentInFixTests,
    requirePrimaryOptionArray,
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
    'stylelint-plugin/no-case-sensitive-name-comparison': 'error',
    'stylelint-plugin/no-comment-loss-in-fix': 'error',
    'stylelint-plugin/no-comment-shift-in-report': 'error',
    'stylelint-plugin/no-replace-in-fix': 'warn',
    'stylelint-plugin/no-stale-raws': 'error',
    'stylelint-plugin/no-untrimmed-value-comparison': 'error',
    'stylelint-plugin/prefer-message-args': 'error',
    'stylelint-plugin/prefer-report-index': 'warn',
    'stylelint-plugin/require-primary-option-array': 'error',
  } satisfies Linter.RulesRecord,
}) satisfies Linter.Config;

export default plugin;
