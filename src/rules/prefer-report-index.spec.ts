import { RuleTester } from '@typescript-eslint/rule-tester';
import dedent from 'dedent';

import { preferReportIndex } from './prefer-report-index.js';

const ruleTester = new RuleTester();

ruleTester.run(preferReportIndex.name, preferReportIndex, {
  valid: [
    {
      name: '`index` and `endIndex`',
      code: 'utils.report({ message, node, index: 0, endIndex: 2, result, ruleName });',
    },
    {
      name: 'whole node',
      code: 'utils.report({ message, node, result, ruleName });',
    },
    {
      name: 'name of an at-rule',
      code: 'utils.report({ message, node: atRule, word: `@${atRule.name}`, result, ruleName });',
    },
    {
      name: 'literal name of an at-rule',
      code: "utils.report({ message, node: atRule, word: '@import', result, ruleName });",
    },
    {
      name: 'name of an at-rule in a variable',
      code: dedent`
        const atName = \`@\${name}\`;
        utils.report({ message, node: atRule, word: atName, result, ruleName });
      `,
    },
    {
      name: 'property of the reported declaration',
      code: 'utils.report({ message, node: decl, word: decl.prop, result, ruleName });',
    },
    {
      name: 'destructured property of the reported declaration',
      code: dedent`
        const { prop: name, value } = decl;
        utils.report({ message, node: decl, word: name, result, ruleName });
      `,
    },
    {
      name: 'property of the reported declaration in a variable',
      code: dedent`
        const prop = decl.prop;
        utils.report({ message, node: decl, word: prop, result, ruleName });
      `,
    },
    {
      name: '`report()` of something else',
      code: 'logger.report({ word: name });',
    },
  ],
  invalid: [
    {
      name: 'any other word',
      code: 'utils.report({ message, node, word: name, result, ruleName });',
      errors: [{ messageId: 'preferIndex', column: 31, endColumn: 41 }],
    },
    {
      name: 'shorthand',
      code: 'utils.report({ message, node, word, result, ruleName });',
      errors: [{ messageId: 'preferIndex' }],
    },
    {
      name: 'property of another declaration',
      code: 'utils.report({ message, node: rule, word: decl.prop, result, ruleName });',
      errors: [{ messageId: 'preferIndex' }],
    },
    {
      name: 'value destructured from the reported declaration',
      code: dedent`
        const { prop, value } = decl;
        utils.report({ message, node: decl, word: value, result, ruleName });
      `,
      errors: [{ messageId: 'preferIndex' }],
    },
    {
      name: 'template which is more than a name',
      code: 'utils.report({ message, node, word: `@${name} ${params}`, result, ruleName });',
      errors: [{ messageId: 'preferIndex' }],
    },
  ],
});
