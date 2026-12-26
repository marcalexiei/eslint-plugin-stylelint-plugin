import { AST_NODE_TYPES } from '@typescript-eslint/types';
import type { TSESTree } from '@typescript-eslint/types';

import { createPluginRule } from '../meta.js';
import { findVariable, getStaticKey, isFunction } from '../utils/ast.js';
import { STRIPPED_FIELDS, getAccesses, getWalkedField, usesRaws } from '../utils/postcss-node.js';
import type { FunctionNode, ScopeVariable } from '../utils/rule-types.js';

/** The function's own name, or the name of what it is assigned to. */
function getFunctionName(node: FunctionNode): string | null {
  if (node.type !== AST_NODE_TYPES.ArrowFunctionExpression && node.id) {
    return node.id.name;
  }

  const { parent } = node;

  if (parent.type === AST_NODE_TYPES.VariableDeclarator) {
    return parent.id.type === AST_NODE_TYPES.Identifier ? parent.id.name : null;
  }

  return parent.type === AST_NODE_TYPES.Property ? getStaticKey(parent) : null;
}

function isInsideFix(node: TSESTree.Node): boolean {
  for (let current = node.parent; current; current = current.parent) {
    if (isFunction(current) && /^fix/i.test(getFunctionName(current) ?? '')) {
      return true;
    }
  }

  return false;
}

/** `value` also exists on the nodes of value and selector parsers, but `prop` does not. */
function isDeclaration(variable: ScopeVariable): boolean {
  return (
    /^decl/i.test(variable.name) ||
    getAccesses(variable).some((access) => getStaticKey(access) === 'prop')
  );
}

export const noCommentLossInFix = createPluginRule({
  name: 'no-comment-loss-in-fix',
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow fixes that remove the comments inside values, params and selectors',
    },
    schema: [],
    messages: {
      commentLoss:
        'PostCSS strips comments from `{{name}}.{{field}}`, so a fix based on it removes them from the source. Start from `{{name}}.raws.{{field}}.raw` when it exists.',
    },
  },
  defaultOptions: [],

  create(context) {
    const { sourceCode } = context;

    return {
      AssignmentExpression(node): void {
        const { left } = node;

        if (
          left.type !== AST_NODE_TYPES.MemberExpression ||
          left.object.type !== AST_NODE_TYPES.Identifier
        ) {
          return;
        }

        const field = getStaticKey(left);
        const variable = findVariable(sourceCode, left.object);

        if (!field || !STRIPPED_FIELDS.has(field) || !variable) {
          return;
        }

        const walkedField = getWalkedField(sourceCode, variable);
        const isPostcssField = walkedField
          ? walkedField === field
          : isInsideFix(node) && (field !== 'value' || isDeclaration(variable));

        if (isPostcssField && !usesRaws(variable, field)) {
          context.report({
            node,
            messageId: 'commentLoss',
            data: { name: variable.name, field },
          });
        }
      },
    };
  },
});
