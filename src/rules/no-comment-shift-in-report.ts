import { AST_NODE_TYPES } from '@typescript-eslint/types';
import type { TSESTree } from '@typescript-eslint/types';

import { createPluginRule } from '../meta.js';
import {
  findVariable,
  getCalleeName,
  getConstantValue,
  getProperty,
  getReadProperty,
  isFunction,
} from '../utils/ast.js';
import { getWalkedField, usesRaws } from '../utils/postcss-node.js';
import type { FunctionNode, ScopeVariable, SourceCode } from '../utils/rule-types.js';
import { getReportProblem } from '../utils/stylelint-report.js';

/** `valueParser()`, `parseSelector()` or `tokenize()`, whose nodes have offsets. */
const PARSER = /parse(?!float|int)|tokeni[sz]e/i;

/** Whether an offset is added to the start of the field, unlike `declarationValueIndex(decl)`. */
function isOffset(sourceCode: SourceCode, node: TSESTree.Node): boolean {
  if (node.type === AST_NODE_TYPES.Identifier) {
    const value = getConstantValue(findVariable(sourceCode, node));

    return value === null || isOffset(sourceCode, value);
  }

  return node.type !== AST_NODE_TYPES.Literal && node.type !== AST_NODE_TYPES.CallExpression;
}

function isInside(node: TSESTree.Node, container: TSESTree.Node): boolean {
  return node.range[0] >= container.range[0] && node.range[1] <= container.range[1];
}

/** The callback which receives the node, and the local functions the node is passed to. */
function getHandlers(sourceCode: SourceCode, variable: ScopeVariable): Array<FunctionNode> {
  const calledFunctions = variable.references.flatMap(({ identifier: { parent } }) =>
    parent.type === AST_NODE_TYPES.CallExpression &&
    parent.callee.type === AST_NODE_TYPES.Identifier
      ? (findVariable(sourceCode, parent.callee)?.defs.map(({ node }) =>
          node.type === AST_NODE_TYPES.VariableDeclarator && node.init ? node.init : node,
        ) ?? [])
      : [],
  );

  return [...variable.defs.map(({ node }) => node), ...calledFunctions].filter((node) =>
    isFunction(node),
  );
}

export const noCommentShiftInReport = createPluginRule({
  name: 'no-comment-shift-in-report',
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow reported positions that are shifted by the comments before them',
    },
    schema: [],
    messages: {
      commentShift:
        'PostCSS strips comments from `{{name}}.{{field}}`, so a position found in it is wrong after a comment. Parse `{{name}}.raws.{{field}}.raw` when it exists.',
    },
  },
  defaultOptions: [],

  create(context) {
    const { sourceCode } = context;
    const reports: Array<TSESTree.Node> = [];
    const parsedFields: Array<{ node: TSESTree.Node; field: string; variable: ScopeVariable }> = [];

    return {
      CallExpression(node): void {
        const problem = getReportProblem(node);

        if (problem) {
          const index = getProperty(problem, 'index');

          if (index && isOffset(sourceCode, index.value)) {
            reports.push(node);
          }

          return;
        }

        const argument = node.arguments.at(0);

        if (!argument || !PARSER.test(getCalleeName(node) ?? '')) {
          return;
        }

        const read = getReadProperty(sourceCode, argument);

        if (read?.object.type !== AST_NODE_TYPES.Identifier) {
          return;
        }

        const variable = findVariable(sourceCode, read.object);
        const field = variable && getWalkedField(sourceCode, variable);

        if (field && field === read.key && !usesRaws(variable, field)) {
          parsedFields.push({ node: argument, field, variable });
        }
      },

      'Program:exit': (): void => {
        for (const { node, field, variable } of parsedFields) {
          const handlers = getHandlers(sourceCode, variable);

          if (reports.some((report) => handlers.some((handler) => isInside(report, handler)))) {
            context.report({
              node,
              messageId: 'commentShift',
              data: { name: variable.name, field },
            });
          }
        }
      },
    };
  },
});
