import type { Rule, Scope, SourceCode } from 'eslint';
import type {
  ArrowFunctionExpression,
  CallExpression,
  Expression,
  FunctionDeclaration,
  FunctionExpression,
  Identifier,
  MemberExpression,
  Node,
  ObjectExpression,
  Property,
} from 'estree';

export type FunctionNode = ArrowFunctionExpression | FunctionDeclaration | FunctionExpression;

export function getParent(node: Node): Node | null {
  return (node as Partial<Rule.NodeParentExtension>).parent ?? null;
}

export function isFunction(node: Node | null | undefined): node is FunctionNode {
  return (
    node?.type === 'ArrowFunctionExpression' ||
    node?.type === 'FunctionDeclaration' ||
    node?.type === 'FunctionExpression'
  );
}

export function getStaticKey(node: MemberExpression | Property): string | null {
  const key = node.type === 'Property' ? node.key : node.property;

  if (!node.computed && key.type === 'Identifier') {
    return key.name;
  }

  return key.type === 'Literal' && typeof key.value === 'string' ? key.value : null;
}

export function getProperty(node: ObjectExpression, name: string): Property | null {
  return (
    node.properties.find(
      (property): property is Property =>
        property.type === 'Property' && getStaticKey(property) === name,
    ) ?? null
  );
}

/** `foo()` and `bar.foo()` are both named `foo`. */
export function getCalleeName(node: CallExpression): string | null {
  const { callee } = node;

  if (callee.type === 'Identifier') {
    return callee.name;
  }

  return callee.type === 'MemberExpression' ? getStaticKey(callee) : null;
}

export function findVariable(sourceCode: SourceCode, node: Identifier): Scope.Variable | null {
  let scope: Scope.Scope | null = sourceCode.getScope(node);

  while (scope) {
    const variable = scope.set.get(node.name);

    if (variable) {
      return variable;
    }

    scope = scope.upper;
  }

  return null;
}

/** The value of a variable which is only assigned where it is declared. */
export function getConstantValue(variable: Scope.Variable | null): Expression | null {
  const [definition, ...others] = variable?.defs ?? [];

  return definition?.type !== 'Variable' ||
    others.length > 0 ||
    definition.node.id.type !== 'Identifier' ||
    variable?.references.some((reference) => reference.isWrite() && !reference.init)
    ? null
    : (definition.node.init ?? null);
}
