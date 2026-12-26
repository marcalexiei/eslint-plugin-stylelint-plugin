import { AST_NODE_TYPES } from '@typescript-eslint/types';
import type { TSESTree } from '@typescript-eslint/types';

import { createPluginRule } from '../meta.js';
import {
  findVariable,
  getCalleeName,
  getConstantValue,
  getReadProperty,
  getStaticKey,
} from '../utils/ast.js';
import { getWalkedField, isDeclaration } from '../utils/postcss-node.js';
import type { SourceCode } from '../utils/rule-types.js';

const LOOKUP_METHODS = new Set(['get', 'has', 'includes', 'indexOf']);

/** Helpers of Stylelint which compare whole strings. */
const MATCHERS = new Set(['matchesStringOrRegExp', 'optionsMatches', 'optionsMatchesEntry']);

/** Whether `node` is the value of a declaration as PostCSS or `getDeclarationValue()` returns it. */
function isWholeValue(sourceCode: SourceCode, node: TSESTree.Node): boolean {
  if (node.type === AST_NODE_TYPES.CallExpression) {
    return (
      getCalleeName(node) === 'getDeclarationValue' ||
      (node.callee.type === AST_NODE_TYPES.MemberExpression &&
        /^to(?:Lower|Upper)Case$/.test(getStaticKey(node.callee) ?? '') &&
        isWholeValue(sourceCode, node.callee.object))
    );
  }

  if (node.type === AST_NODE_TYPES.Identifier) {
    const value = getConstantValue(findVariable(sourceCode, node));

    if (value) {
      return isWholeValue(sourceCode, value);
    }
  }

  const read = getReadProperty(sourceCode, node);

  if (read?.key !== 'value' || read.object.type !== AST_NODE_TYPES.Identifier) {
    return false;
  }

  const variable = findVariable(sourceCode, read.object);

  return (
    variable !== null &&
    (getWalkedField(sourceCode, variable) === 'value' || isDeclaration(variable))
  );
}

/** A string which a value with a space at its end cannot be equal to. */
function isTrimmedString(node: TSESTree.Node | null): boolean {
  return (
    node?.type === AST_NODE_TYPES.Literal &&
    typeof node.value === 'string' &&
    node.value !== '' &&
    node.value === node.value.trim()
  );
}

/** Whether `node` is a regular expression which the text must end with. */
function isEndRegex(sourceCode: SourceCode, node: TSESTree.Node): boolean {
  if (node.type === AST_NODE_TYPES.Identifier) {
    const value = getConstantValue(findVariable(sourceCode, node));

    return value !== null && isEndRegex(sourceCode, value);
  }

  return (
    node.type === AST_NODE_TYPES.Literal &&
    'regex' in node &&
    /(?<!\\|\\s\*)\$\)*$/.test(node.regex.pattern)
  );
}

export const noUntrimmedValueComparison = createPluginRule({
  name: 'no-untrimmed-value-comparison',
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow comparing the value of a declaration without trimming it',
    },
    schema: [],
    messages: {
      untrimmed:
        'PostCSS keeps the space before a comment at the end of a value, which this comparison does not expect. Use `trim()` first.',
    },
  },
  defaultOptions: [],

  create(context) {
    const { sourceCode } = context;

    function check(node: TSESTree.Node): void {
      if (isWholeValue(sourceCode, node)) {
        context.report({ node, messageId: 'untrimmed' });
      }
    }

    return {
      BinaryExpression({ operator, left, right }): void {
        if (!/^[!=]==?$/.test(operator)) {
          return;
        }

        if (isTrimmedString(right)) {
          check(left);
        } else if (isTrimmedString(left) || isWholeValue(sourceCode, left)) {
          check(right);
        }
      },

      SwitchStatement({ discriminant, cases }): void {
        if (cases.some(({ test }) => isTrimmedString(test))) {
          check(discriminant);
        }
      },

      MemberExpression({ computed, property }): void {
        if (computed) {
          check(property);
        }
      },

      CallExpression(node): void {
        const { callee } = node;
        const name = getCalleeName(node) ?? '';
        const argument = node.arguments.at(0);

        if (MATCHERS.has(name)) {
          for (const item of node.arguments) {
            check(item);
          }

          return;
        }

        if (!argument || callee.type !== AST_NODE_TYPES.MemberExpression) {
          return;
        }

        if (name === 'endsWith') {
          check(callee.object);
        } else if (
          name === 'test'
            ? isEndRegex(sourceCode, callee.object)
            : LOOKUP_METHODS.has(name) && !isWholeValue(sourceCode, callee.object)
        ) {
          check(argument);
        }
      },
    };
  },
});
