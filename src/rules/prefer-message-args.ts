import { AST_NODE_TYPES } from '@typescript-eslint/types';
import type { TSESTree } from '@typescript-eslint/types';

import { createPluginRule } from '../meta.js';
import { findVariable, getCalleeName, getConstantValue, getProperty } from '../utils/ast.js';
import type { ReportFixFunction, SourceCode } from '../utils/rule-types.js';
import { getReportProblem } from '../utils/stylelint-report.js';

function isMessagesObject(sourceCode: SourceCode, node: TSESTree.Expression): boolean {
  if (node.type !== AST_NODE_TYPES.Identifier) {
    return false;
  }

  const value = getConstantValue(findVariable(sourceCode, node));

  return (
    /messages$/i.test(node.name) ||
    (value?.type === AST_NODE_TYPES.CallExpression && getCalleeName(value) === 'ruleMessages')
  );
}

/** `messages.rejected(name)`: without arguments there is nothing to lose. */
function isMessageCall(
  sourceCode: SourceCode,
  node: TSESTree.Node,
): node is TSESTree.CallExpression {
  return (
    node.type === AST_NODE_TYPES.CallExpression &&
    node.arguments.length > 0 &&
    node.callee.type === AST_NODE_TYPES.MemberExpression &&
    isMessagesObject(sourceCode, node.callee.object)
  );
}

function getPossibleValues(sourceCode: SourceCode, node: TSESTree.Node): Array<TSESTree.Node> {
  if (node.type === AST_NODE_TYPES.ConditionalExpression) {
    return [node.consequent, node.alternate].flatMap((branch) =>
      getPossibleValues(sourceCode, branch),
    );
  }

  if (node.type === AST_NODE_TYPES.Identifier) {
    const variable = findVariable(sourceCode, node);

    return variable?.defs.at(0)?.type === 'Variable'
      ? variable.references.flatMap(({ writeExpr }) => writeExpr ?? [])
      : [];
  }

  return [node];
}

function createFix(
  sourceCode: SourceCode,
  problem: TSESTree.ObjectExpression,
  message: TSESTree.Property,
): ReportFixFunction | null {
  const { value } = message;

  if (value.type !== AST_NODE_TYPES.CallExpression || getProperty(problem, 'messageArgs')) {
    return null;
  }

  const openingParen = sourceCode.getTokenAfter(value.callee, (token) => token.value === '(');
  const closingParen = sourceCode.getLastToken(value);

  if (!openingParen || !closingParen) {
    return null;
  }

  const isMultiline = problem.loc.start.line !== problem.loc.end.line;
  const [messageStart] = message.range;
  const indent = sourceCode.text
    .slice(messageStart - message.loc.start.column, messageStart)
    .replaceAll(/\S/g, ' ');
  const separator = isMultiline ? `,\n${indent}` : ', ';

  return (fixer) => [
    fixer.replaceTextRange(openingParen.range, `${separator}messageArgs: [`),
    fixer.replaceTextRange(closingParen.range, ']'),
  ];
}

export const preferMessageArgs = createPluginRule({
  name: 'prefer-message-args',
  meta: {
    type: 'problem',
    docs: {
      description: 'Require message arguments to be passed to `report()` as `messageArgs`',
    },
    fixable: 'code',
    schema: [],
    messages: {
      preferMessageArgs:
        'Pass the message function as `message` and its arguments as `messageArgs`, otherwise custom `message` and `severity` functions do not receive them.',
    },
  },
  defaultOptions: [],

  create(context) {
    const { sourceCode } = context;

    return {
      CallExpression(node): void {
        const problem = getReportProblem(node);
        const message = problem && getProperty(problem, 'message');

        if (!message) {
          return;
        }

        for (const value of getPossibleValues(sourceCode, message.value)) {
          if (isMessageCall(sourceCode, value)) {
            context.report({
              node: value,
              messageId: 'preferMessageArgs',
              fix: value === message.value ? createFix(sourceCode, problem, message) : null,
            });
          }
        }
      },
    };
  },
});
