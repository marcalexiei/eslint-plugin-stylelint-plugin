import type { Rule, Scope, SourceCode } from 'eslint';
import type { Expression, Identifier, MemberExpression, Node } from 'estree';

import { getRuleURL } from '../meta.js';
import { findVariable, getCalleeName, getParent, getStaticKey, isFunction } from '../utils/ast.js';
import type { FunctionNode } from '../utils/ast.js';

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
  if (node.type !== 'ArrowFunctionExpression' && node.id) {
    return node.id.name;
  }

  const parent = getParent(node);

  if (parent?.type === 'VariableDeclarator') {
    return parent.id.type === 'Identifier' ? parent.id.name : null;
  }

  return parent?.type === 'Property' ? getStaticKey(parent) : null;
}

function isInsideFix(node: Node): boolean {
  for (let current = getParent(node); current; current = getParent(current)) {
    if (isFunction(current) && /^fix/i.test(getFunctionName(current) ?? '')) {
      return true;
    }
  }

  return false;
}

function getDeclarator(node: Node): Identifier | null {
  const parent = getParent(node);

  return parent?.type === 'VariableDeclarator' && parent.id.type === 'Identifier'
    ? parent.id
    : null;
}

/** The field of the PostCSS node which a `walk*()` callback receives as `variable`. */
function getWalkedField(sourceCode: SourceCode, variable: Scope.Variable): string | null {
  const [definition] = variable.defs;

  if (definition?.type !== 'Parameter') {
    return null;
  }

  const callback = definition.node;

  if (callback.params[0] !== definition.name) {
    return null;
  }

  const name = callback.type === 'FunctionDeclaration' ? callback.id : getDeclarator(callback);
  const usages = name
    ? (findVariable(sourceCode, name)?.references.map(
        (reference) => reference.identifier as Node,
      ) ?? [])
    : [callback];

  for (const usage of usages) {
    const call = getParent(usage);

    if (call?.type === 'CallExpression' && call.arguments.includes(usage as Expression)) {
      const field = FIELD_BY_WALKER.get(getCalleeName(call) ?? '');

      if (field) {
        return field;
      }
    }
  }

  return null;
}

function getAccesses(variable: Scope.Variable): Array<MemberExpression> {
  return variable.references.flatMap((reference) => {
    const parent = getParent(reference.identifier as Node);

    return parent?.type === 'MemberExpression' && parent.object === reference.identifier
      ? [parent]
      : [];
  });
}

/** Whether the raw text is used: `getDeclarationValue(node)`, `node.raws.value`, or `node.raws` as a whole. */
function usesRaws(variable: Scope.Variable, field: string): boolean {
  const isReadElsewhere = variable.references.some((reference) => {
    const parent = getParent(reference.identifier as Node);

    return parent?.type === 'CallExpression'
      ? RAW_GETTER.test(getCalleeName(parent) ?? '')
      : parent?.type === 'VariableDeclarator' &&
          parent.id.type === 'ObjectPattern' &&
          parent.id.properties.some(
            (property) => property.type === 'Property' && getStaticKey(property) === 'raws',
          );
  });

  return (
    isReadElsewhere ||
    getAccesses(variable).some((access) => {
      if (getStaticKey(access) !== 'raws') {
        return false;
      }

      const parent = getParent(access);

      return parent?.type === 'MemberExpression' && parent.object === access
        ? getStaticKey(parent) === field
        : parent?.type === 'VariableDeclarator';
    })
  );
}

/** `value` also exists on the nodes of value and selector parsers, but `prop` does not. */
function isDeclaration(variable: Scope.Variable): boolean {
  return (
    /^decl/i.test(variable.name) ||
    getAccesses(variable).some((access) => getStaticKey(access) === 'prop')
  );
}

export const noCommentLossInFix: Rule.RuleModule = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow fixes that remove the comments inside values, params and selectors',
      recommended: true,
      url: getRuleURL('no-comment-loss-in-fix'),
    },
    schema: [],
    messages: {
      commentLoss:
        'PostCSS strips comments from `{{name}}.{{field}}`, so a fix based on it removes them from the source. Start from `{{name}}.raws.{{field}}.raw` when it exists.',
    },
  },

  create(context) {
    const { sourceCode } = context;

    return {
      AssignmentExpression(node): void {
        const { left } = node;

        if (left.type !== 'MemberExpression' || left.object.type !== 'Identifier') {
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
};
