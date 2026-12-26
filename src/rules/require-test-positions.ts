import { AST_NODE_TYPES } from '@typescript-eslint/types';
import type { TSESTree } from '@typescript-eslint/types';

import { createPluginRule } from '../meta.js';
import { getCalleeName, getProperty } from '../utils/ast.js';

const POSITIONS = ['line', 'column', 'endLine', 'endColumn'];

function getObjects(node: TSESTree.Node | undefined): Array<TSESTree.ObjectExpression> {
  return node?.type === AST_NODE_TYPES.ArrayExpression
    ? node.elements.filter((element) => element?.type === AST_NODE_TYPES.ObjectExpression)
    : [];
}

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
        const schema = node.arguments.at(0);

        if (
          getCalleeName(node) !== 'testRule' ||
          schema?.type !== AST_NODE_TYPES.ObjectExpression
        ) {
          return;
        }

        for (const testCase of getObjects(getProperty(schema, 'reject')?.value)) {
          const warnings = getProperty(testCase, 'warnings');

          if (warnings) {
            for (const warning of getObjects(warnings.value)) {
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
