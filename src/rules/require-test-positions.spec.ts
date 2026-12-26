import { RuleTester } from '@typescript-eslint/rule-tester';
import dedent from 'dedent';

import { requireTestPositions } from './require-test-positions.js';

const ruleTester = new RuleTester();

ruleTester.run(requireTestPositions.name, requireTestPositions, {
  valid: [
    {
      name: 'all positions',
      code: 'testRule({ reject: [{ code: "a", line: 1, column: 1, endLine: 1, endColumn: 2 }] });',
    },
    {
      name: 'accepted cases',
      code: 'testRule({ accept: [{ code: "a" }] });',
    },
    {
      name: 'all positions in `warnings`',
      code: dedent`
        testRule({
          reject: [
            { code: 'a', warnings: [{ line: 1, column: 1, endLine: 1, endColumn: 2 }] },
          ],
        });
      `,
    },
    {
      name: 'cases which cannot be resolved',
      code: 'testRule({ reject: [...cases, shared, { ...shared, code: "a" }] }); testRule(schema);',
    },
    {
      name: 'other functions',
      code: 'run({ reject: [{ code: "a" }] });',
    },
  ],
  invalid: [
    {
      name: 'no positions',
      code: 'testRule({ reject: [{ code: "a" }] });',
      errors: [
        {
          messageId: 'missingPositions',
          data: { positions: '`line`, `column`, `endLine`, `endColumn`' },
          column: 21,
        },
      ],
    },
    {
      name: 'no end',
      code: 'testRule({ reject: [{ code: "a", line: 1, column: 1 }] });',
      errors: [
        {
          messageId: 'missingPositions',
          data: { positions: '`endLine`, `endColumn`' },
        },
      ],
    },
    {
      name: 'incomplete `warnings`',
      code: dedent`
        testRule({
          reject: [
            {
              code: 'a',
              warnings: [
                { line: 1, column: 1, endLine: 1, endColumn: 2 },
                { line: 1, column: 1, endLine: 1 },
              ],
            },
          ],
        });
      `,
      errors: [
        {
          messageId: 'missingPositions',
          data: { positions: '`endColumn`' },
          line: 7,
        },
      ],
    },
  ],
});
