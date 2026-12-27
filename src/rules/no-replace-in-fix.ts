import { AST_NODE_TYPES } from '@typescript-eslint/types';
import type { TSESTree } from '@typescript-eslint/types';

import { createPluginRule } from '../meta.js';
import { findVariable, getCalleeName, getReadProperty, resolveConstant } from '../utils/ast.js';
import { RAW_GETTER, isPostcssField } from '../utils/postcss-node.js';
import type { SourceCode } from '../utils/rule-types.js';
import { isInsideFix } from '../utils/stylelint-fix.js';

/** Whether `node` is the whole text of a field, such as `decl.value` or `getDeclarationValue(decl)`. */
function isWholeField(sourceCode: SourceCode, reference: TSESTree.Node): boolean {
  const node = resolveConstant(sourceCode, reference);

  if (node.type === AST_NODE_TYPES.CallExpression) {
    return RAW_GETTER.test(getCalleeName(node) ?? '');
  }

  const read = getReadProperty(sourceCode, node);

  if (!read?.key || read.object.type !== AST_NODE_TYPES.Identifier) {
    return false;
  }

  const variable = findVariable(sourceCode, read.object);

  return variable !== null && isPostcssField(sourceCode, variable, read.key);
}

/** Whether `node` is a regular expression which only matches at the start of the text. */
function isStartRegex(node: TSESTree.Node): boolean {
  return (
    node.type === AST_NODE_TYPES.Literal &&
    'regex' in node &&
    node.regex.pattern.startsWith('^') &&
    !node.regex.flags.includes('m')
  );
}

export const noReplaceInFix = createPluginRule({
  name: 'no-replace-in-fix',
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow fixes that search the whole value, params or selector for the problem',
    },
    schema: [],
    messages: {
      replace:
        'This searches the whole text again, so it can change something else than the reported problem. Change the parsed node which was reported instead.',
    },
  },
  defaultOptions: [],

  create(context) {
    const { sourceCode } = context;

    return {
      CallExpression(node): void {
        const { callee } = node;
        const pattern = node.arguments.at(0);

        if (
          pattern &&
          callee.type === AST_NODE_TYPES.MemberExpression &&
          /^replace(?:All)?$/.test(getCalleeName(node) ?? '') &&
          isInsideFix(node) &&
          isWholeField(sourceCode, callee.object) &&
          !isStartRegex(resolveConstant(sourceCode, pattern))
        ) {
          context.report({ node, messageId: 'replace' });
        }
      },
    };
  },
});
