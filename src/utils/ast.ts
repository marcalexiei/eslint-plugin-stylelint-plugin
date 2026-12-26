import { AST_NODE_TYPES } from '@typescript-eslint/types';
import type { TSESTree } from '@typescript-eslint/types';

import type { FunctionNode, Scope, ScopeVariable, SourceCode } from './rule-types.js';

export function isFunction(node: TSESTree.Node): node is FunctionNode {
  return (
    node.type === AST_NODE_TYPES.ArrowFunctionExpression ||
    node.type === AST_NODE_TYPES.FunctionDeclaration ||
    node.type === AST_NODE_TYPES.FunctionExpression
  );
}

export function getStaticKey(node: TSESTree.MemberExpression | TSESTree.Property): string | null {
  const key = node.type === AST_NODE_TYPES.Property ? node.key : node.property;

  if (!node.computed && key.type === AST_NODE_TYPES.Identifier) {
    return key.name;
  }

  return key.type === AST_NODE_TYPES.Literal && typeof key.value === 'string' ? key.value : null;
}

export function getProperty(
  node: TSESTree.ObjectExpression,
  name: string,
): TSESTree.Property | null {
  return (
    node.properties.find(
      (property): property is Exclude<TSESTree.ObjectLiteralElement, TSESTree.SpreadElement> =>
        property.type === AST_NODE_TYPES.Property && getStaticKey(property) === name,
    ) ?? null
  );
}

/** `foo()` and `bar.foo()` are both named `foo`. */
export function getCalleeName({ callee }: TSESTree.CallExpression): string | null {
  if (callee.type === AST_NODE_TYPES.Identifier) {
    return callee.name;
  }

  return callee.type === AST_NODE_TYPES.MemberExpression ? getStaticKey(callee) : null;
}

export function findVariable(
  sourceCode: SourceCode,
  node: TSESTree.Identifier,
): ScopeVariable | null {
  for (let scope: Scope | null = sourceCode.getScope(node); scope; scope = scope.upper) {
    const variable = scope.set.get(node.name);

    if (variable) {
      return variable;
    }
  }

  return null;
}

/** The value of a variable which is only assigned where it is declared. */
export function getConstantValue(variable: ScopeVariable | null): TSESTree.Expression | null {
  if (variable?.defs.length !== 1) {
    return null;
  }

  const [definition] = variable.defs;

  return definition.type !== 'Variable' ||
    definition.node.id.type !== AST_NODE_TYPES.Identifier ||
    variable.references.some((reference) => reference.isWrite() && !reference.init)
    ? null
    : definition.node.init;
}

/** The property `node` reads, directly or through a variable: `decl.prop`, `const { prop } = decl`. */
export function getReadProperty(
  sourceCode: SourceCode,
  node: TSESTree.Node,
): { object: TSESTree.Node; key: string | null } | null {
  if (node.type === AST_NODE_TYPES.MemberExpression) {
    return { object: node.object, key: getStaticKey(node) };
  }

  if (node.type !== AST_NODE_TYPES.Identifier) {
    return null;
  }

  const variable = findVariable(sourceCode, node);
  const value = getConstantValue(variable);

  if (value) {
    return getReadProperty(sourceCode, value);
  }

  const definition = variable?.defs.at(0);

  if (
    definition?.type !== 'Variable' ||
    definition.node.id.type !== AST_NODE_TYPES.ObjectPattern ||
    !definition.node.init
  ) {
    return null;
  }

  const property = definition.node.id.properties.find(
    (item) => item.type === AST_NODE_TYPES.Property && item.value === definition.name,
  );

  return property?.type === AST_NODE_TYPES.Property
    ? { object: definition.node.init, key: getStaticKey(property) }
    : null;
}
