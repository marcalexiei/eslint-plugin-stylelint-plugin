import { AST_NODE_TYPES } from '@typescript-eslint/types';
import type { TSESTree } from '@typescript-eslint/types';

import { createPluginRule } from '../meta.js';
import { findVariable, getCalleeName, getStaticKey, isFunction } from '../utils/ast.js';
import type { FunctionNode, ScopeVariable, SourceCode } from '../utils/rule-types.js';

/** The field PostCSS strips comments from, by the method that walks its node. */
const FIELD_BY_WALKER = new Map([
  ['walkAtRules', 'params'],
  ['walkDecls', 'value'],
  ['walkRules', 'selector'],
]);

const FIELDS = new Set(FIELD_BY_WALKER.values());

/** Helpers which return the raw text, named as in Stylelint. */
const RAW_GETTER = /^get(?:AtRuleParams|DeclarationValue|RuleSelector)$/;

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

function getDeclarator(node: TSESTree.Node): TSESTree.Identifier | null {
  const { parent } = node;

  return parent?.type === AST_NODE_TYPES.VariableDeclarator &&
    parent.id.type === AST_NODE_TYPES.Identifier
    ? parent.id
    : null;
}

/** The field of the PostCSS node which a `walk*()` callback receives as `variable`. */
function getWalkedField(sourceCode: SourceCode, variable: ScopeVariable): string | null {
  const definition = variable.defs.at(0);

  if (definition?.type !== 'Parameter') {
    return null;
  }

  const callback = definition.node;

  if (!isFunction(callback) || callback.params[0] !== definition.name) {
    return null;
  }

  const name =
    callback.type === AST_NODE_TYPES.FunctionDeclaration ? callback.id : getDeclarator(callback);
  const usages = name
    ? (findVariable(sourceCode, name)?.references.map(
        (reference): TSESTree.Node => reference.identifier,
      ) ?? [])
    : [callback];

  for (const usage of usages) {
    const call = usage.parent;

    if (
      call?.type === AST_NODE_TYPES.CallExpression &&
      call.arguments.includes(usage as TSESTree.Expression)
    ) {
      const field = FIELD_BY_WALKER.get(getCalleeName(call) ?? '');

      if (field) {
        return field;
      }
    }
  }

  return null;
}

function getAccesses(variable: ScopeVariable): Array<TSESTree.MemberExpression> {
  return variable.references.flatMap((reference) => {
    const { parent } = reference.identifier;

    return parent.type === AST_NODE_TYPES.MemberExpression && parent.object === reference.identifier
      ? [parent]
      : [];
  });
}

/** Whether the raw text is used: `getDeclarationValue(node)`, `node.raws.value`, or `node.raws` as a whole. */
function usesRaws(variable: ScopeVariable, field: string): boolean {
  const isReadElsewhere = variable.references.some((reference) => {
    const { parent } = reference.identifier;

    return parent.type === AST_NODE_TYPES.CallExpression
      ? RAW_GETTER.test(getCalleeName(parent) ?? '')
      : parent.type === AST_NODE_TYPES.VariableDeclarator &&
          parent.id.type === AST_NODE_TYPES.ObjectPattern &&
          parent.id.properties.some(
            (property) =>
              property.type === AST_NODE_TYPES.Property && getStaticKey(property) === 'raws',
          );
  });

  return (
    isReadElsewhere ||
    getAccesses(variable).some((access) => {
      if (getStaticKey(access) !== 'raws') {
        return false;
      }

      const { parent } = access;

      return parent.type === AST_NODE_TYPES.MemberExpression && parent.object === access
        ? getStaticKey(parent) === field
        : parent.type === AST_NODE_TYPES.VariableDeclarator;
    })
  );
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

        if (!field || !FIELDS.has(field) || !variable) {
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
