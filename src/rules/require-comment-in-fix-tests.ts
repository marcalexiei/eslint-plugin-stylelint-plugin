import { AST_NODE_TYPES } from '@typescript-eslint/types';
import type { TSESTree } from '@typescript-eslint/types';

import { createPluginRule } from '../meta.js';
import { getProperty, hasSpread } from '../utils/ast.js';
import { getObjects, getTestSchema } from '../utils/stylelint-test.js';

/** `//` starts a comment only after a space, which tells it from the one in a URL. */
const COMMENT = /\/\*|(?:^|\s)\/\//;

/** The text of a string, or `null` when a part of it is unknown. */
function getText(node: TSESTree.Node): string | null {
  if (node.type === AST_NODE_TYPES.Literal) {
    return String(node.value);
  }

  const template = node.type === AST_NODE_TYPES.TaggedTemplateExpression ? node.quasi : node;

  return template.type === AST_NODE_TYPES.TemplateLiteral && template.expressions.length === 0
    ? template.quasis[0].value.raw
    : null;
}

/** Whether every case of `reject` is written in place. */
function isComplete(schema: TSESTree.ObjectExpression): boolean {
  const list = getProperty(schema, 'reject')?.value;

  return list
    ? list.type === AST_NODE_TYPES.ArrayExpression &&
        list.elements.length === getObjects(schema, 'reject').length
    : !hasSpread(schema);
}

export const requireCommentInFixTests = createPluginRule({
  name: 'require-comment-in-fix-tests',
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Require a test which checks that the fix of a rule keeps the comments',
    },
    schema: [],
    messages: {
      missingComment:
        'No `fixed` code in this file contains a comment: a fix that removes comments would go unnoticed.',
    },
  },
  defaultOptions: [],

  create(context) {
    let firstFix: TSESTree.Property | null = null;
    let hasFixedCode = false;
    // also set when a case cannot be read, as it could contain one
    let hasComment = false;

    return {
      CallExpression(node): void {
        const schema = getTestSchema(node);

        if (!schema) {
          return;
        }

        const fix = getProperty(schema, 'fix');

        if (fix?.value.type !== AST_NODE_TYPES.Literal || fix.value.value !== true) {
          return;
        }

        firstFix ??= fix;
        hasComment ||= !isComplete(schema);

        for (const testCase of getObjects(schema, 'reject')) {
          const fixed = getProperty(testCase, 'fixed');

          if (!fixed) {
            hasComment ||= hasSpread(testCase);
          } else if (!getProperty(testCase, 'unfixable')) {
            const text = getText(fixed.value);

            hasFixedCode = true;
            hasComment ||= text === null || COMMENT.test(text);
          }
        }
      },

      'Program:exit': function checkProgram(): void {
        if (firstFix && hasFixedCode && !hasComment) {
          context.report({ node: firstFix, messageId: 'missingComment' });
        }
      },
    };
  },
});
