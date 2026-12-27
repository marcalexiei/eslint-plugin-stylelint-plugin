import { AST_NODE_TYPES } from '@typescript-eslint/types';
import type { TSESTree } from '@typescript-eslint/types';

import { getDeclarator, getStaticKey, isFunction } from './ast.js';
import type { FunctionNode } from './rule-types.js';

/** The function's own name, or the name of what it is assigned to. */
function getFunctionName(node: FunctionNode): string | null {
  if (node.type !== AST_NODE_TYPES.ArrowFunctionExpression && node.id) {
    return node.id.name;
  }

  const { parent } = node;

  return parent.type === AST_NODE_TYPES.Property
    ? getStaticKey(parent)
    : (getDeclarator(node)?.name ?? null);
}

/** Whether `node` is in a function named like `fix`. */
export function isInsideFix(node: TSESTree.Node): boolean {
  for (let current = node.parent; current; current = current.parent) {
    if (isFunction(current) && /^fix/i.test(getFunctionName(current) ?? '')) {
      return true;
    }
  }

  return false;
}
