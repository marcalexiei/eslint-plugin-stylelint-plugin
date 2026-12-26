import { RuleTester } from '@typescript-eslint/rule-tester';
import dedent from 'dedent';

import { noIdenticalTests } from './no-identical-tests.js';

const ruleTester = new RuleTester();

ruleTester.run(noIdenticalTests.name, noIdenticalTests, {
  valid: [
    {
      name: 'different code',
      code: 'testRule({ accept: [{ code: "a" }, { code: "b" }] });',
    },
    {
      name: 'code which differs by its whitespace',
      code: 'testRule({ accept: [{ code: "a {}" }, { code: "a  {}" }, { code: `a\n{}` }] });',
    },
    {
      name: 'different expectations',
      code: 'testRule({ reject: [{ code: "a", line: 1 }, { code: "a", line: 2 }] });',
    },
    {
      name: 'same case in another list or another call',
      code: dedent`
        testRule({ accept: [{ code: 'a' }], reject: [{ code: 'a' }] });
        testRule({ accept: [{ code: 'a' }], config: ['always'] });
      `,
    },
    {
      name: 'spread which overrides another property',
      code: 'testRule({ reject: [{ line: 1, ...shared }, { ...shared, line: 1 }] });',
    },
    {
      name: 'cases which are not objects',
      code: 'testRule({ accept: [shared, shared, ...cases], reject: cases }); testRule(schema);',
    },
    {
      name: 'other functions',
      code: 'run({ accept: [{ code: "a" }, { code: "a" }] });',
    },
  ],
  invalid: [
    {
      name: 'identical cases, with another format and order',
      code: dedent`
        testRule({
          reject: [
            { code: 'a', line: 1, warnings: [{ line: 1 }] },
            { code: 'b' },
            {
              line: 1,
              code: 'a',
              warnings: [{line: 1}]
            },
          ],
        });
      `,
      output: dedent`
        testRule({
          reject: [
            { code: 'a', line: 1, warnings: [{ line: 1 }] },
            { code: 'b' },
          ],
        });
      `,
      errors: [{ messageId: 'identical', data: { line: 3 }, line: 5, column: 5 }],
    },
    {
      name: 'same description, repeated',
      code: 'testRule({ accept: [{ code: "a", description: "x" }, { code: "a", description: "x" }, { code: "a", description: "x" }] });',
      output: [
        'testRule({ accept: [{ code: "a", description: "x" }, { code: "a", description: "x" }] });',
        'testRule({ accept: [{ code: "a", description: "x" }] });',
      ],
      errors: [{ messageId: 'identical' }, { messageId: 'identical' }],
    },
    {
      name: 'no fix for another description',
      code: 'testRule({ accept: [{ code: "a", description: "x" }, { code: "a", description: "y" }, { code: "a" }] });',
      output: null,
      errors: [{ messageId: 'identical' }, { messageId: 'identical' }],
    },
    {
      name: 'no fix which removes a comment',
      code: dedent`
        testRule({
          accept: [
            { code: 'a' },
            // nested
            { code: 'a' },
          ],
        });
      `,
      output: null,
      errors: [{ messageId: 'identical' }],
    },
  ],
});
