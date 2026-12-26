import { AST_NODE_TYPES } from '@typescript-eslint/types';
import type { TSESTree } from '@typescript-eslint/types';

import { createPluginRule } from '../meta.js';
import { getProperty } from '../utils/ast.js';
import type { ReportFixFunction, SourceCode } from '../utils/rule-types.js';
import { getObjects, getTestSchema } from '../utils/stylelint-test.js';

/** The code of `node`, whatever its formatting. */
function getTokensText(sourceCode: SourceCode, node: TSESTree.Node): string {
  return sourceCode
    .getTokens(node)
    .map((token) => token.value)
    .join('\n');
}

/** What a test case checks: its properties in any order, without `description`. */
function getContent(sourceCode: SourceCode, testCase: TSESTree.ObjectExpression): string {
  const description = getProperty(testCase, 'description');
  const hasSpread = testCase.properties.some(({ type }) => type === AST_NODE_TYPES.SpreadElement);
  const properties = testCase.properties
    .filter((property) => property !== description)
    .map((property) => getTokensText(sourceCode, property));

  // the order matters when a spread can override a property
  return (hasSpread ? properties : properties.toSorted()).join('\n\n');
}

function getDescription(sourceCode: SourceCode, testCase: TSESTree.ObjectExpression): string {
  const description = getProperty(testCase, 'description');

  return description ? getTokensText(sourceCode, description.value) : '';
}

function createFix(
  sourceCode: SourceCode,
  testCase: TSESTree.ObjectExpression,
): ReportFixFunction | null {
  // the comma after the previous case
  const comma = sourceCode.getTokenBefore(testCase);

  if (!comma) {
    return null;
  }

  const range = [comma.range[0], testCase.range[1]] as const;
  const hasComment = sourceCode
    .getAllComments()
    .some((comment) => comment.range[0] >= range[0] && comment.range[1] <= range[1]);

  const removeCase: ReportFixFunction = (fixer) => fixer.replaceTextRange(range, '');

  return hasComment ? null : removeCase;
}

export const noIdenticalTests = createPluginRule({
  name: 'no-identical-tests',
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow identical test cases in `testRule()`',
    },
    fixable: 'code',
    schema: [],
    messages: {
      identical: 'This test case checks the same as the one on line {{line}}.',
    },
  },
  defaultOptions: [],

  create(context) {
    const { sourceCode } = context;

    return {
      CallExpression(node): void {
        const schema = getTestSchema(node);

        if (!schema) {
          return;
        }

        for (const list of ['accept', 'reject']) {
          const firstByContent = new Map<string, TSESTree.ObjectExpression>();

          for (const testCase of getObjects(schema, list)) {
            const content = getContent(sourceCode, testCase);
            const first = firstByContent.get(content);

            if (!first) {
              firstByContent.set(content, testCase);
              continue;
            }

            // another description hints at a variant that was never written
            const isSameTest =
              getDescription(sourceCode, first) === getDescription(sourceCode, testCase);

            context.report({
              node: testCase,
              messageId: 'identical',
              data: { line: first.loc.start.line },
              fix: isSameTest ? createFix(sourceCode, testCase) : null,
            });
          }
        }
      },
    };
  },
});
