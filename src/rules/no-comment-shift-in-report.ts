import { AST_NODE_TYPES } from '@typescript-eslint/types';
import type { TSESTree } from '@typescript-eslint/types';

import { createPluginRule } from '../meta.js';
import {
  findVariable,
  getCalleeName,
  getDeclarator,
  getProperty,
  getReadProperty,
  getStaticKey,
  isFunction,
  isInside,
  resolveConstant,
} from '../utils/ast.js';
import { isPostcssField, usesRaws } from '../utils/postcss-node.js';
import type { FunctionNode, ScopeVariable, SourceCode } from '../utils/rule-types.js';
import { getReportProblem } from '../utils/stylelint-report.js';

/** `valueParser()`, `tokenize()` or `findFontFamily()`, whose nodes have offsets. */
const PARSER = /parse(?!float|int)|tokeni[sz]e/i;
const FINDER = /^find[A-Z]/;

/** A field of a PostCSS node whose text gives a position. */
interface FieldUsage {
  node: TSESTree.Node;
  field: string;
  variable: ScopeVariable;
}

/** Whether an offset is added to the start of the field, unlike `declarationValueIndex(decl)`. */
function isOffset(sourceCode: SourceCode, node: TSESTree.Node): boolean {
  const { type } = resolveConstant(sourceCode, node);

  return type !== AST_NODE_TYPES.Literal && type !== AST_NODE_TYPES.CallExpression;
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

/** The field `node` reads, unless the raw text of its PostCSS node is used as well. */
function getFieldUsage(sourceCode: SourceCode, node: TSESTree.Node): FieldUsage | null {
  const read = getReadProperty(sourceCode, node);

  if (!read?.key || read.object.type !== AST_NODE_TYPES.Identifier) {
    return null;
  }

  const variable = findVariable(sourceCode, read.object);

  return variable && isPostcssField(sourceCode, variable, read.key) && !usesRaws(variable, read.key)
    ? { node, field: read.key, variable }
    : null;
}

/** The text a parser receives: `tokenize(text)` or `tokenize({ css: text })`. */
function getParsedText(node: TSESTree.CallExpression): TSESTree.Node | null {
  const argument = node.arguments.at(0);
  const name = getCalleeName(node) ?? '';

  if (!argument || !(PARSER.test(name) || FINDER.test(name))) {
    return null;
  }

  return argument.type === AST_NODE_TYPES.ObjectExpression
    ? (getProperty(argument, 'css')?.value ?? null)
    : argument;
}

/** What the calls of a local function pass as its parameter `node`. */
function getPassedArguments(
  sourceCode: SourceCode,
  node: TSESTree.Node,
): { handler: FunctionNode; values: Array<TSESTree.Node> } | null {
  const definition =
    node.type === AST_NODE_TYPES.Identifier ? findVariable(sourceCode, node)?.defs.at(0) : null;

  if (definition?.type !== 'Parameter' || !isFunction(definition.node)) {
    return null;
  }

  const handler = definition.node;
  const name =
    handler.type === AST_NODE_TYPES.FunctionDeclaration ? handler.id : getDeclarator(handler);
  const position = handler.params.findIndex((param) => param === definition.name);
  const references = (name && findVariable(sourceCode, name)?.references) ?? [];

  return {
    handler,
    values: references.flatMap(({ identifier }) => {
      const { parent } = identifier;

      return parent.type === AST_NODE_TYPES.CallExpression && parent.callee === identifier
        ? parent.arguments.slice(position, position + 1)
        : [];
    }),
  };
}

/** The `decl.value` in `index + decl.value.length`. */
function getMeasuredText(
  sourceCode: SourceCode,
  reference: TSESTree.Node,
  seen = new Set<TSESTree.Node>(),
): TSESTree.Node | null {
  const node = resolveConstant(sourceCode, reference);

  // constants can refer to each other while the code is being written
  if (seen.has(node)) {
    return null;
  }

  seen.add(node);

  if (node.type === AST_NODE_TYPES.BinaryExpression) {
    return (
      getMeasuredText(sourceCode, node.left, seen) ?? getMeasuredText(sourceCode, node.right, seen)
    );
  }

  return node.type === AST_NODE_TYPES.MemberExpression && getStaticKey(node) === 'length'
    ? node.object
    : null;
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
        'PostCSS strips comments from `{{name}}.{{field}}`, so a position or a length found in it is wrong after a comment. Use `{{name}}.raws.{{field}}.raw` while `{{name}}.raws.{{field}}.value` still equals `{{name}}.{{field}}`.',
    },
  },
  defaultOptions: [],

  create(context) {
    const { sourceCode } = context;
    const reports: Array<TSESTree.Node> = [];
    const parsedFields: Array<{ usage: FieldUsage; handlers: Array<FunctionNode> }> = [];
    const measuredFields: Array<FieldUsage> = [];

    function checkReport(node: TSESTree.Node, problem: TSESTree.ObjectExpression): void {
      const index = getProperty(problem, 'index');
      const endIndex = getProperty(problem, 'endIndex');
      const measuredText = endIndex && getMeasuredText(sourceCode, endIndex.value);
      const usage = measuredText && getFieldUsage(sourceCode, measuredText);

      if (index && isOffset(sourceCode, index.value)) {
        reports.push(node);
      }

      if (usage) {
        measuredFields.push(usage);
      }
    }

    return {
      CallExpression(node): void {
        const problem = getReportProblem(node);

        if (problem) {
          checkReport(node, problem);
          return;
        }

        const text = getParsedText(node);

        if (!text) {
          return;
        }

        const usage = getFieldUsage(sourceCode, text);

        if (usage) {
          parsedFields.push({ usage, handlers: getHandlers(sourceCode, usage.variable) });
          return;
        }

        const passed = getPassedArguments(sourceCode, text);

        for (const value of passed?.values ?? []) {
          const passedUsage = getFieldUsage(sourceCode, value);

          if (passed && passedUsage) {
            parsedFields.push({ usage: passedUsage, handlers: [passed.handler] });
          }
        }
      },

      'Program:exit': (): void => {
        const shiftedFields = parsedFields
          .filter(({ handlers }) =>
            reports.some((report) => handlers.some((handler) => isInside(report, handler))),
          )
          .map(({ usage }) => usage);
        const parsedVariables = new Set(shiftedFields.map(({ variable }) => variable));
        // parsing the raw text also gives the right length
        const lengths = measuredFields.filter(({ variable }) => !parsedVariables.has(variable));

        // several reports or parsers can use the same field
        const usages = new Map([...shiftedFields, ...lengths].map((usage) => [usage.node, usage]));

        for (const { node, field, variable } of usages.values()) {
          context.report({
            node,
            messageId: 'commentShift',
            data: { name: variable.name, field },
          });
        }
      },
    };
  },
});
