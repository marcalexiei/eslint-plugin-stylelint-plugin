import { AST_NODE_TYPES } from '@typescript-eslint/types';
import type { TSESTree } from '@typescript-eslint/types';

import { createPluginRule } from '../meta.js';
import { findVariable, getConstantValue, getProperty, getStaticKey } from '../utils/ast.js';
import type { SourceCode } from '../utils/rule-types.js';
import { getReportProblem } from '../utils/stylelint-report.js';

/** Whether `node` is `target.prop`, or a variable destructured from it. */
function isPropOf(sourceCode: SourceCode, node: TSESTree.Node, target: string): boolean {
  if (node.type === AST_NODE_TYPES.MemberExpression) {
    return getStaticKey(node) === 'prop' && sourceCode.getText(node.object) === target;
  }

  if (node.type !== AST_NODE_TYPES.Identifier) {
    return false;
  }

  const variable = findVariable(sourceCode, node);
  const value = getConstantValue(variable);

  if (value) {
    return isPropOf(sourceCode, value, target);
  }

  const definition = variable?.defs.at(0);

  return (
    definition?.type === 'Variable' &&
    definition.node.id.type === AST_NODE_TYPES.ObjectPattern &&
    definition.node.init !== null &&
    sourceCode.getText(definition.node.init) === target &&
    definition.node.id.properties.some(
      (property) =>
        property.type === AST_NODE_TYPES.Property &&
        getStaticKey(property) === 'prop' &&
        property.value === definition.name,
    )
  );
}

/** `@name`, which can only be the start of an at-rule. */
function isAtRuleName(sourceCode: SourceCode, node: TSESTree.Node): boolean {
  if (node.type === AST_NODE_TYPES.Identifier) {
    const value = getConstantValue(findVariable(sourceCode, node));

    return value !== null && isAtRuleName(sourceCode, value);
  }

  if (node.type === AST_NODE_TYPES.TemplateLiteral) {
    const text = node.quasis.map((quasi) => quasi.value.raw).join('');

    return text === '@' && node.expressions.length === 1 && node.quasis[0].value.raw === '@';
  }

  return (
    node.type === AST_NODE_TYPES.Literal &&
    typeof node.value === 'string' &&
    /^@[\w-]+$/.test(node.value)
  );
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
          isAtRuleName(sourceCode, word.value) ||
          (target && isPropOf(sourceCode, word.value, sourceCode.getText(target.value)))
        ) {
          return;
        }

        context.report({ node: word, messageId: 'preferIndex' });
      },
    };
  },
});
