import { AST_NODE_TYPES } from '@typescript-eslint/types';
import type { TSESTree } from '@typescript-eslint/types';

import { createPluginRule } from '../meta.js';
import { getProperty, getReadProperty, getStaticKey, isFunction, isInside } from '../utils/ast.js';
import { STRIPPED_FIELDS } from '../utils/postcss-node.js';
import type { SourceCode } from '../utils/rule-types.js';

/** Whether `node` is `decl.raws`, or a variable which holds it. */
function isRaws(sourceCode: SourceCode, node: TSESTree.Node): boolean {
  const read = getReadProperty(sourceCode, node);

  return read
    ? read.key === 'raws'
    : node.type === AST_NODE_TYPES.Identifier && node.name === 'raws';
}

/** The field whose raw `node` holds: `params` for `atRule.raws.params`. */
function getRawField(sourceCode: SourceCode, node: TSESTree.Node): string | null {
  const read = getReadProperty(sourceCode, node);

  return read?.key && STRIPPED_FIELDS.has(read.key) && isRaws(sourceCode, read.object)
    ? read.key
    : null;
}

/** The function `node` is in, or the whole program. */
function getContainer(node: TSESTree.Node): TSESTree.Node {
  let current = node;

  while (current.parent && !isFunction(current)) {
    current = current.parent;
  }

  return current;
}

interface Usage {
  node: TSESTree.Node;
  container: TSESTree.Node;
  field: string;
}

export const noStaleRaws = createPluginRule({
  name: 'no-stale-raws',
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow reading a raw text without checking that it is still current',
    },
    schema: [],
    messages: {
      staleRaw:
        '`raws.{{field}}.raw` keeps the old text after a fix changes `{{field}}`. Use it only when `raws.{{field}}.value` still equals `{{field}}`.',
    },
  },
  defaultOptions: [],

  create(context) {
    const { sourceCode } = context;
    const reads: Array<Usage> = [];
    const checks: Array<Usage> = [];

    function add(list: Array<Usage>, node: TSESTree.Node, raw: TSESTree.Node): void {
      const field = getRawField(sourceCode, raw);

      if (field) {
        list.push({ node, container: getContainer(node), field });
      }
    }

    return {
      BinaryExpression(node): void {
        if (!/^[!=]==?$/.test(node.operator)) {
          return;
        }

        for (const operand of [node.left, node.right]) {
          const read = getReadProperty(sourceCode, operand);

          if (read?.key === 'value') {
            add(checks, node, read.object);
          }
        }
      },

      MemberExpression(node): void {
        const { parent } = node;
        const isWritten =
          parent.type === AST_NODE_TYPES.AssignmentExpression && parent.left === node;

        if (getStaticKey(node) === 'raw' && !isWritten) {
          add(reads, node, node.object);
        }
      },

      VariableDeclarator(node): void {
        if (
          node.init &&
          node.id.type === AST_NODE_TYPES.ObjectPattern &&
          getProperty(node.id, 'raw')
        ) {
          add(reads, node, node.init);
        }
      },

      'Program:exit': function checkProgram(): void {
        const reported: Array<Usage> = [];

        for (const read of reads) {
          const { node, container, field } = read;
          const isChecked = checks.some(
            (check) => check.field === field && isInside(node, check.container),
          );
          // `raws.value.raw ? raws.value.raw : value` is one problem
          const isRepeated = reported.some(
            (other) => other.field === field && other.container === container,
          );

          if (!isChecked && !isRepeated) {
            reported.push(read);
            context.report({ node, messageId: 'staleRaw', data: { field } });
          }
        }
      },
    };
  },
});
