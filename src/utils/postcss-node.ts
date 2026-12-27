import { AST_NODE_TYPES } from '@typescript-eslint/types';
import type { TSESTree } from '@typescript-eslint/types';

import {
  findVariable,
  getCalleeName,
  getDeclarator,
  getProperty,
  getStaticKey,
  isFunction,
} from './ast.js';
import type { ScopeVariable, SourceCode } from './rule-types.js';

/** The field PostCSS strips comments from, by the method that walks its node. */
const FIELD_BY_WALKER = new Map([
  ['walkAtRules', 'params'],
  ['walkDecls', 'value'],
  ['walkRules', 'selector'],
]);

export const STRIPPED_FIELDS = new Set(FIELD_BY_WALKER.values());

/** Helpers which return the raw text, named as in Stylelint. */
export const RAW_GETTER = /^get(?:AtRuleParams|DeclarationValue|RuleSelector)$/;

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

/** Whether `node` is `object[key]`. */
function isAccess(
  node: TSESTree.Node,
  object: TSESTree.Node,
  key: string,
): node is TSESTree.MemberExpression {
  return (
    node.type === AST_NODE_TYPES.MemberExpression &&
    node.object === object &&
    getStaticKey(node) === key
  );
}

/** Whether the raw text is used: `getDeclarationValue(node)`, `node.raws.value`, or `node.raws` as a whole. */
export function usesRaws(variable: ScopeVariable, field: string): boolean {
  return variable.references.some(({ identifier }) => {
    const { parent } = identifier;

    if (parent.type === AST_NODE_TYPES.CallExpression) {
      return RAW_GETTER.test(getCalleeName(parent) ?? '');
    }

    if (parent.type === AST_NODE_TYPES.VariableDeclarator) {
      return (
        parent.id.type === AST_NODE_TYPES.ObjectPattern && getProperty(parent.id, 'raws') !== null
      );
    }

    if (!isAccess(parent, identifier, 'raws')) {
      return false;
    }

    const { parent: usage } = parent;

    return usage.type === AST_NODE_TYPES.VariableDeclarator || isAccess(usage, parent, field);
  });
}

/** `value` also exists on the nodes of value and selector parsers, but `prop` does not. */
export function isDeclaration(variable: ScopeVariable): boolean {
  return (
    /^decl/i.test(variable.name) ||
    variable.references.some(({ identifier }) => isAccess(identifier.parent, identifier, 'prop'))
  );
}

/** Whether `field` of `variable` is one PostCSS strips comments from. */
export function isPostcssField(
  sourceCode: SourceCode,
  variable: ScopeVariable,
  field: string,
): boolean {
  const walkedField = getWalkedField(sourceCode, variable);

  return walkedField
    ? walkedField === field
    : STRIPPED_FIELDS.has(field) && (field !== 'value' || isDeclaration(variable));
}
