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

export function getStaticString(node: TSESTree.Node | null): string | null {
  return node?.type === AST_NODE_TYPES.Literal && typeof node.value === 'string'
    ? node.value
    : null;
}

export function getStaticKey(node: TSESTree.MemberExpression | TSESTree.Property): string | null {
  const key = node.type === AST_NODE_TYPES.Property ? node.key : node.property;

  return !node.computed && key.type === AST_NODE_TYPES.Identifier ? key.name : getStaticString(key);
}

export function getProperty(
  node: TSESTree.ObjectExpression | TSESTree.ObjectPattern,
  name: string,
): TSESTree.Property | null {
  const properties: Array<TSESTree.Node> = node.properties;

  return (
    properties.find(
      (property): property is TSESTree.Property =>
        property.type === AST_NODE_TYPES.Property && getStaticKey(property) === name,
    ) ?? null
  );
}

export function hasSpread(node: TSESTree.ObjectExpression): boolean {
  return node.properties.some(({ type }) => type === AST_NODE_TYPES.SpreadElement);
}

/** The variable `node` is assigned to where it is declared. */
export function getDeclarator(node: TSESTree.Node): TSESTree.Identifier | null {
  const { parent } = node;

  return parent?.type === AST_NODE_TYPES.VariableDeclarator &&
    parent.id.type === AST_NODE_TYPES.Identifier
    ? parent.id
    : null;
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

/** `node` without the wrapper of an optional chain. */
function unwrapChain(node: TSESTree.Node): TSESTree.Node {
  return node.type === AST_NODE_TYPES.ChainExpression ? node.expression : node;
}

export function isInside(node: TSESTree.Node, container: TSESTree.Node): boolean {
  return node.range[0] >= container.range[0] && node.range[1] <= container.range[1];
}

/** `node`, or the value of the constant it names. */
export function resolveConstant(sourceCode: SourceCode, node: TSESTree.Node): TSESTree.Node {
  // the code can be invalid while it is being written: `const a = a`
  const seen = new Set<TSESTree.Node>();
  let current = unwrapChain(node);

  while (current.type === AST_NODE_TYPES.Identifier) {
    const value = getConstantValue(findVariable(sourceCode, current));

    if (!value || seen.has(value) || isInside(current, value)) {
      break;
    }

    seen.add(value);
    current = unwrapChain(value);
  }

  return current;
}

/** The property `node` reads, directly or through a variable: `decl.prop`, `const { prop } = decl`. */
export function getReadProperty(
  sourceCode: SourceCode,
  reference: TSESTree.Node,
): { object: TSESTree.Node; key: string | null } | null {
  const node = resolveConstant(sourceCode, reference);

  if (node.type === AST_NODE_TYPES.MemberExpression) {
    return { object: node.object, key: getStaticKey(node) };
  }

  if (node.type !== AST_NODE_TYPES.Identifier) {
    return null;
  }

  const definition = findVariable(sourceCode, node)?.defs.at(0);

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
