import { AST_NODE_TYPES } from '@typescript-eslint/types';
import type { TSESTree } from '@typescript-eslint/types';

import { findVariable, getCalleeName, getStaticKey, isFunction } from './ast.js';
import type { ScopeVariable, SourceCode } from './rule-types.js';

/** The field PostCSS strips comments from, by the method that walks its node. */
const FIELD_BY_WALKER = new Map([
  ['walkAtRules', 'params'],
  ['walkDecls', 'value'],
  ['walkRules', 'selector'],
]);

export const STRIPPED_FIELDS = new Set(FIELD_BY_WALKER.values());

/** Helpers which return the raw text, named as in Stylelint. */
const RAW_GETTER = /^get(?:AtRuleParams|DeclarationValue|RuleSelector)$/;

function getDeclarator(node: TSESTree.Node): TSESTree.Identifier | null {
  const { parent } = node;

  return parent?.type === AST_NODE_TYPES.VariableDeclarator &&
    parent.id.type === AST_NODE_TYPES.Identifier
    ? parent.id
    : null;
}

/** The field of the PostCSS node which a `walk*()` callback receives as `variable`. */
export function getWalkedField(sourceCode: SourceCode, variable: ScopeVariable): string | null {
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
export function usesRaws(variable: ScopeVariable, field: string): boolean {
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
export function isDeclaration(variable: ScopeVariable): boolean {
  return (
    /^decl/i.test(variable.name) ||
    getAccesses(variable).some((access) => getStaticKey(access) === 'prop')
  );
}
