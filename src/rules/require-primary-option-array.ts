import { AST_NODE_TYPES } from '@typescript-eslint/types';
import type { TSESTree } from '@typescript-eslint/types';

import { createPluginRule } from '../meta.js';
import { getCalleeName, getStaticKey, isFunction } from '../utils/ast.js';
import type { FunctionNode } from '../utils/rule-types.js';

/** Methods which arrays have, and strings do not. */
const ARRAY_METHODS = new Set([
  'every',
  'filter',
  'find',
  'flat',
  'flatMap',
  'forEach',
  'join',
  'map',
  'reduce',
  'some',
]);

/** Whether `node` is `(primary) => (root, result) => {}`. */
function isStylelintRule(node: FunctionNode): boolean {
  const returned =
    node.body.type === AST_NODE_TYPES.BlockStatement
      ? node.body.body.find((statement) => statement.type === AST_NODE_TYPES.ReturnStatement)
          ?.argument
      : node.body;

  if (!returned || !isFunction(returned)) {
    return false;
  }

  const root = returned.params.at(0);

  return root?.type === AST_NODE_TYPES.Identifier && /root$/i.test(root.name);
}

/** Whether `node` is used as a list: `[].concat(node)`, `[node].flat()`, `node.map()`… */
function isUsedAsList(node: TSESTree.Node): boolean {
  const { parent } = node;

  switch (parent?.type) {
    case AST_NODE_TYPES.CallExpression:
      return ['concat', 'isArray'].includes(getCalleeName(parent) ?? '') && parent.callee !== node;
    case AST_NODE_TYPES.MemberExpression:
      return parent.object === node && ARRAY_METHODS.has(getStaticKey(parent) ?? '');
    case AST_NODE_TYPES.ArrayExpression:
      return (
        parent.parent.type === AST_NODE_TYPES.MemberExpression &&
        getStaticKey(parent.parent) === 'flat'
      );
    case AST_NODE_TYPES.SpreadElement:
      return parent.parent.type === AST_NODE_TYPES.ArrayExpression;
    case AST_NODE_TYPES.ForOfStatement:
      return parent.right === node;
    default:
      return false;
  }
}

export const requirePrimaryOptionArray = createPluginRule({
  name: 'require-primary-option-array',
  meta: {
    type: 'problem',
    docs: {
      description: 'Require `primaryOptionArray` when the primary option of a rule can be a list',
    },
    schema: [],
    messages: {
      missing:
        '`{{name}}` can be a list, but without `rule.primaryOptionArray = true` Stylelint reads `["a", "b"]` as the option "a" with the secondary options "b".',
    },
  },
  defaultOptions: [],

  create(context) {
    const { sourceCode } = context;
    const lists: Array<{ node: TSESTree.Node; name: string }> = [];
    let hasPrimaryOptionArray = false;

    function checkFunction(node: FunctionNode): void {
      const primary = node.params.at(0);

      if (primary?.type !== AST_NODE_TYPES.Identifier || !isStylelintRule(node)) {
        return;
      }

      const list = sourceCode
        .getScope(node)
        .set.get(primary.name)
        ?.references.find(({ identifier }) => isUsedAsList(identifier));

      if (list) {
        lists.push({ node: list.identifier, name: primary.name });
      }
    }

    return {
      ArrowFunctionExpression: checkFunction,
      FunctionDeclaration: checkFunction,
      FunctionExpression: checkFunction,

      MemberExpression(node): void {
        hasPrimaryOptionArray ||= getStaticKey(node) === 'primaryOptionArray';
      },

      Property(node): void {
        hasPrimaryOptionArray ||= getStaticKey(node) === 'primaryOptionArray';
      },

      'Program:exit': (): void => {
        if (hasPrimaryOptionArray) {
          return;
        }

        for (const { node, name } of lists) {
          context.report({ node, messageId: 'missing', data: { name } });
        }
      },
    };
  },
});
