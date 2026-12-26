import type { Rule, SourceCode } from 'eslint';
import type {
  Expression,
  Node,
  ObjectExpression,
  Property,
  SimpleCallExpression,
  Super,
} from 'estree';

import { getRuleURL } from '../meta.js';
import { findVariable, getCalleeName, getConstantValue, getProperty } from '../utils/ast.js';
import { getReportProblem } from '../utils/stylelint-report.js';

function isMessagesObject(sourceCode: SourceCode, node: Expression | Super): boolean {
  if (node.type !== 'Identifier') {
    return false;
  }

  const value = getConstantValue(findVariable(sourceCode, node));

  return (
    /messages$/i.test(node.name) ||
    (value?.type === 'CallExpression' && getCalleeName(value) === 'ruleMessages')
  );
}

/** `messages.rejected(name)`: without arguments there is nothing to lose. */
function isMessageCall(sourceCode: SourceCode, node: Node): node is SimpleCallExpression {
  return (
    node.type === 'CallExpression' &&
    node.arguments.length > 0 &&
    node.callee.type === 'MemberExpression' &&
    isMessagesObject(sourceCode, node.callee.object)
  );
}

function getPossibleValues(sourceCode: SourceCode, node: Node): Array<Node> {
  if (node.type === 'ConditionalExpression') {
    return [node.consequent, node.alternate].flatMap((branch) =>
      getPossibleValues(sourceCode, branch),
    );
  }

  if (node.type === 'Identifier') {
    const variable = findVariable(sourceCode, node);

    return (variable?.references ?? []).flatMap((reference) =>
      reference.writeExpr && variable?.defs[0]?.type === 'Variable'
        ? [reference.writeExpr as Node]
        : [],
    );
  }

  return [node];
}

function createFix(
  sourceCode: SourceCode,
  problem: ObjectExpression,
  message: Property,
): Rule.ReportFixer | null {
  const { value } = message;

  if (value.type !== 'CallExpression' || getProperty(problem, 'messageArgs')) {
    return null;
  }

  const openingParen = sourceCode.getTokenAfter(value.callee, (token) => token.value === '(');
  const closingParen = sourceCode.getLastToken(value);

  if (!openingParen || !closingParen) {
    return null;
  }

  const isMultiline = problem.loc?.start.line !== problem.loc?.end.line;
  const indent = ' '.repeat(message.loc?.start.column ?? 0);
  const separator = isMultiline ? `,\n${indent}` : ', ';

  return (fixer) => [
    fixer.replaceTextRange(openingParen.range, `${separator}messageArgs: [`),
    fixer.replaceTextRange(closingParen.range, ']'),
  ];
}

export const preferMessageArgs: Rule.RuleModule = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Require message arguments to be passed to `report()` as `messageArgs`',
      recommended: true,
      url: getRuleURL('prefer-message-args'),
    },
    fixable: 'code',
    schema: [],
    messages: {
      preferMessageArgs:
        'Pass the message function as `message` and its arguments as `messageArgs`, otherwise custom `message` and `severity` functions do not receive them.',
    },
  },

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
};
