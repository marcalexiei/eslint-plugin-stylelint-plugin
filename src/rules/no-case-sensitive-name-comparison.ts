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
import type { SourceCode } from '../utils/rule-types.js';

/** `function` and `import` are left out: Sass has its own, which are case-sensitive. */
const CSS_AT_RULES = [
  'charset',
  'color-profile',
  'container',
  'counter-style',
  'custom-media',
  'custom-selector',
  'font-face',
  'font-feature-values',
  'font-palette-values',
  'keyframes',
  'layer',
  'media',
  'namespace',
  'page',
  'position-try',
  'property',
  'scope',
  'starting-style',
  'supports',
  'view-transition',
];

/** Whether `text` is a name CSS matches in any case, unlike `--custom-property` and `$variable`. */
const NAME_MATCHERS = new Map<string, (text: string) => boolean>([
  ['name', (text): boolean => CSS_AT_RULES.includes(text)],
  ['prop', (text): boolean => /^-?[a-z][a-z-]*$/.test(text)],
]);

/** The property holding the name which `walk*()` compares with its first argument. */
const KEY_BY_WALKER = new Map([
  ['walkAtRules', 'name'],
  ['walkDecls', 'prop'],
]);

function isName(node: TSESTree.Node | null, key: string): boolean {
  return (
    node?.type === AST_NODE_TYPES.Literal &&
    typeof node.value === 'string' &&
    NAME_MATCHERS.get(key)?.(node.value) === true
  );
}

function isCaseSensitiveRegex(node: TSESTree.Node, key: string): boolean {
  if (
    node.type !== AST_NODE_TYPES.Literal ||
    !(node.value instanceof RegExp) ||
    node.value.ignoreCase
  ) {
    return false;
  }

  const regex = node.value;

  return key === 'name'
    ? CSS_AT_RULES.some((name) => regex.test(name) && !regex.test(name.toUpperCase()))
    : !/^\^?\\?(?:--|[$@])/.test(regex.source) && /[a-z]/.test(regex.source.replaceAll(/\\./g, ''));
}

/** Whether `node` is a list with names, or one imported from another file. */
function isNameList(sourceCode: SourceCode, node: TSESTree.Node, key: string): boolean {
  if (node.type === AST_NODE_TYPES.Identifier) {
    const variable = findVariable(sourceCode, node);
    const value = getConstantValue(variable);

    return value
      ? isNameList(sourceCode, value, key)
      : variable?.defs.at(0)?.type === 'ImportBinding';
  }

  if (node.type === AST_NODE_TYPES.NewExpression) {
    const values = node.arguments.at(0);

    return values !== undefined && isNameList(sourceCode, values, key);
  }

  return (
    node.type === AST_NODE_TYPES.ArrayExpression &&
    node.elements.some((element) => isName(element, key))
  );
}

export const noCaseSensitiveNameComparison = createPluginRule({
  name: 'no-case-sensitive-name-comparison',
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow case-sensitive comparisons of property and at-rule names',
    },
    schema: [],
    messages: {
      caseSensitive:
        'CSS matches this name in any case, but this comparison only in lowercase. Compare `name.toLowerCase()`, or use a regular expression with the `i` flag.',
    },
  },
  defaultOptions: [],

  create(context) {
    const { sourceCode } = context;

    /** `prop` or `name` when `node` reads it as written in the source. */
    function getNameKey(node: TSESTree.Node): string | null {
      const key = getReadProperty(sourceCode, node)?.key ?? '';

      return NAME_MATCHERS.has(key) ? key : null;
    }

    function report(node: TSESTree.Node): void {
      context.report({ node, messageId: 'caseSensitive' });
    }

    return {
      BinaryExpression(node): void {
        if (!/^[!=]==?$/.test(node.operator)) {
          return;
        }

        const leftKey = getNameKey(node.left);
        const rightKey = getNameKey(node.right);

        if ((leftKey && isName(node.right, leftKey)) || (rightKey && isName(node.left, rightKey))) {
          report(node);
        }
      },

      SwitchStatement(node): void {
        const key = getNameKey(node.discriminant);

        if (key && node.cases.some(({ test }) => isName(test, key))) {
          report(node.discriminant);
        }
      },

      CallExpression(node): void {
        const { callee } = node;
        const argument = node.arguments.at(0);

        if (!argument || callee.type !== AST_NODE_TYPES.MemberExpression) {
          return;
        }

        const walkerKey = KEY_BY_WALKER.get(getCalleeName(node) ?? '');

        if (walkerKey) {
          if (isName(argument, walkerKey) || isCaseSensitiveRegex(argument, walkerKey)) {
            report(argument);
          }

          return;
        }

        const key = getNameKey(argument);

        if (
          key &&
          ['has', 'includes'].includes(getStaticKey(callee) ?? '') &&
          isNameList(sourceCode, callee.object, key)
        ) {
          report(node);
        }
      },
    };
  },
});
