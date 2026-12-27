import { AST_NODE_TYPES } from '@typescript-eslint/types';
import type { TSESTree } from '@typescript-eslint/types';

import { createPluginRule } from '../meta.js';
import { getProperty, getReadProperty, getStaticString, resolveConstant } from '../utils/ast.js';
import type { SourceCode } from '../utils/rule-types.js';
import { getReportProblem } from '../utils/stylelint-report.js';

/** Whether `node` is `target.prop`, or a variable holding it. */
function isPropOf(sourceCode: SourceCode, node: TSESTree.Node, target: string): boolean {
  const read = getReadProperty(sourceCode, node);

  return read?.key === 'prop' && sourceCode.getText(read.object) === target;
}

/** `@name`, which can only be the start of an at-rule. */
function isAtRuleName(node: TSESTree.Node): boolean {
  if (node.type === AST_NODE_TYPES.TemplateLiteral) {
    const [start, end] = node.quasis;

    return node.expressions.length === 1 && start.value.raw === '@' && end.value.raw === '';
  }

  return /^@[\w-]+$/.test(getStaticString(node) ?? '');
}

export const preferReportIndex = createPluginRule({
  name: 'prefer-report-index',
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Prefer `index` and `endIndex` over `word` in `report()` calls',
    },
    schema: [],
    messages: {
      preferIndex:
        '`word` reports its first occurrence in the node, which can be the wrong one. Use `index` and `endIndex` instead.',
    },
  },
  defaultOptions: [],

  create(context) {
    const { sourceCode } = context;

    return {
      CallExpression(node): void {
        const problem = getReportProblem(node);
        const word = problem && getProperty(problem, 'word');

        if (!word) {
          return;
        }

        const target = getProperty(problem, 'node');

        // Both always are at the start of the node
        if (
          isAtRuleName(resolveConstant(sourceCode, word.value)) ||
          (target && isPropOf(sourceCode, word.value, sourceCode.getText(target.value)))
        ) {
          return;
        }

        context.report({ node: word, messageId: 'preferIndex' });
      },
    };
  },
});
