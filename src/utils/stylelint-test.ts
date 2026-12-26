import { AST_NODE_TYPES } from '@typescript-eslint/types';
import type { TSESTree } from '@typescript-eslint/types';

import { getCalleeName, getProperty } from './ast.js';

/** The objects written in the list which `node[name]` holds. */
export function getObjects(
  node: TSESTree.ObjectExpression,
  name: string,
): Array<TSESTree.ObjectExpression> {
  const list = getProperty(node, name)?.value;

  return list?.type === AST_NODE_TYPES.ArrayExpression
    ? list.elements.filter((element) => element?.type === AST_NODE_TYPES.ObjectExpression)
    : [];
}

/** The argument of a `testRule()` call. */
export function getTestSchema(node: TSESTree.CallExpression): TSESTree.ObjectExpression | null {
  const schema = node.arguments.at(0);

  return getCalleeName(node) === 'testRule' && schema?.type === AST_NODE_TYPES.ObjectExpression
    ? schema
    : null;
}
