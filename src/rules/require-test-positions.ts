import type { Rule } from 'eslint';
import type { Node, ObjectExpression } from 'estree';

import { getRuleURL } from '../meta.js';
import { getCalleeName, getProperty } from '../utils/ast.js';

const POSITIONS = ['line', 'column', 'endLine', 'endColumn'];

function getObjects(node: Node | undefined): Array<ObjectExpression> {
  return node?.type === 'ArrayExpression'
    ? node.elements.filter((element) => element?.type === 'ObjectExpression')
    : [];
}

export const requireTestPositions: Rule.RuleModule = {
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Require the start and end positions of the problems expected by `testRule()`',
      recommended: false,
      url: getRuleURL('require-test-positions'),
    },
    schema: [],
    messages: {
      missingPositions: 'Missing {{positions}}: a wrong range would go unnoticed.',
    },
  },

  create(context) {
    function check(node: ObjectExpression): void {
      // Any position could come from the spread object
      if (node.properties.some(({ type }) => type === 'SpreadElement')) {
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
        const [schema] = node.arguments;

        if (getCalleeName(node) !== 'testRule' || schema?.type !== 'ObjectExpression') {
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
};
