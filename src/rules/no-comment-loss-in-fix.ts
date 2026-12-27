import { AST_NODE_TYPES } from '@typescript-eslint/types';

import { createPluginRule } from '../meta.js';
import { findVariable, getStaticKey } from '../utils/ast.js';
import {
  STRIPPED_FIELDS,
  getWalkedField,
  isPostcssField,
  usesRaws,
} from '../utils/postcss-node.js';
import { isInsideFix } from '../utils/stylelint-fix.js';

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
        'PostCSS strips comments from `{{name}}.{{field}}`, so a fix based on it removes them from the source. Start from `{{name}}.raws.{{field}}.raw` while `{{name}}.raws.{{field}}.value` still equals `{{name}}.{{field}}`.',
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

        if (!field || !STRIPPED_FIELDS.has(field) || !variable) {
          return;
        }

        const isFix = getWalkedField(sourceCode, variable) !== null || isInsideFix(node);

        if (isFix && isPostcssField(sourceCode, variable, field) && !usesRaws(variable, field)) {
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
