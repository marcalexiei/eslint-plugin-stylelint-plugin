import { AST_NODE_TYPES } from '@typescript-eslint/types';
import type { TSESTree } from '@typescript-eslint/types';

import { getCalleeName, getProperty } from './ast.js';

/**
 * The argument of a `stylelint.utils.report()` call.
 * `result` and `ruleName` are required there, and tell it from other `report()`s.
 */
export function getReportProblem(node: TSESTree.CallExpression): TSESTree.ObjectExpression | null {
  const problem = node.arguments.at(0);

  return getCalleeName(node) === 'report' &&
    problem?.type === AST_NODE_TYPES.ObjectExpression &&
    getProperty(problem, 'result') &&
    getProperty(problem, 'ruleName')
    ? problem
    : null;
}
