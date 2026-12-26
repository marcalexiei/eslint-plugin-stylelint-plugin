import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

import plugin from '../src/index.js';

const code = `
import stylelint from 'stylelint';

const { utils } = stylelint;
const ruleName = 'plugin/rule';
const messages = utils.ruleMessages(ruleName, { rejected: (name) => name });

export function rule() {
  return (root, result) => {
    root.walkDecls((decl) => {
      utils.report({
        message: messages.rejected(decl.value),
        node: decl,
        word: decl.value,
        result,
        ruleName,
        fix: () => {
          decl.value = 'a';
        },
      });
    });
  };
}
`;

describe('recommended config', () => {
  it('should report the mistakes of a Stylelint rule', async () => {
    const eslint = new ESLint({
      overrideConfigFile: true,
      overrideConfig: plugin.configs.recommended,
    });

    const [result] = await eslint.lintText(code);

    expect(result?.messages.map(({ ruleId, severity }) => [ruleId, severity])).toStrictEqual([
      ['stylelint-plugin/prefer-message-args', 2],
      ['stylelint-plugin/prefer-report-index', 1],
      ['stylelint-plugin/no-comment-loss-in-fix', 2],
    ]);
  });

  it('should only enable rules marked as recommended', () => {
    const recommended = Object.entries(plugin.rules)
      .filter(([, rule]) => rule.meta?.docs?.recommended)
      .map(([name]) => `stylelint-plugin/${name}`);

    expect(Object.keys(plugin.configs.recommended.rules ?? {})).toStrictEqual(recommended);
  });
});
