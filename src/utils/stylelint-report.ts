import type { CallExpression, ObjectExpression } from 'estree';

import { getCalleeName, getProperty } from './ast.js';

/**
 * The argument of a `stylelint.utils.report()` call.
 * `result` and `ruleName` are required there, and tell it from other `report()`s.
 */
export function getReportProblem(node: CallExpression): ObjectExpression | null {
  const [problem] = node.arguments;

  return getCalleeName(node) === 'report' &&
    problem?.type === 'ObjectExpression' &&
    getProperty(problem, 'result') &&
    getProperty(problem, 'ruleName')
    ? problem
    : null;
}
