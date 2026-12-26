import { AST_NODE_TYPES } from '@typescript-eslint/types';
import type { TSESTree } from '@typescript-eslint/types';

import { createPluginRule } from '../meta.js';
import { getProperty } from '../utils/ast.js';
import { getObjects, getTestSchema } from '../utils/stylelint-test.js';

const POSITIONS = ['line', 'column', 'endLine', 'endColumn'];

export const requireTestPositions = createPluginRule({
  name: 'require-test-positions',
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Require the start and end positions of the problems expected by `testRule()`',
    },
    schema: [],
    messages: {
      missingPositions: 'Missing {{positions}}: a wrong range would go unnoticed.',
    },
  },
  defaultOptions: [],

  create(context) {
    function check(node: TSESTree.ObjectExpression): void {
      // Any position could come from the spread object
      if (node.properties.some(({ type }) => type === AST_NODE_TYPES.SpreadElement)) {
        return;
      }

      const missing = POSITIONS.filter((name) => !getProperty(node, name));

      if (missing.length > 0) {
        context.report({
          node,
          messageId: 'missingPositions',
          data: { positions: missing.map((name) => `\`${name}\``).join(', ') },
        });
      }
    }

    return {
      CallExpression(node): void {
        const schema = getTestSchema(node);

        if (!schema) {
          return;
        }

        for (const testCase of getObjects(schema, 'reject')) {
          if (getProperty(testCase, 'warnings')) {
            for (const warning of getObjects(testCase, 'warnings')) {
              check(warning);
            }
          } else {
            check(testCase);
          }
        }
      },
    };
  },
});
