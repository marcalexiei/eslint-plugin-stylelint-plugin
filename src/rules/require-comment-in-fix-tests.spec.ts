import { RuleTester } from '@typescript-eslint/rule-tester';
import dedent from 'dedent';

import { requireCommentInFixTests } from './require-comment-in-fix-tests.js';

const ruleTester = new RuleTester();

ruleTester.run(requireCommentInFixTests.name, requireCommentInFixTests, {
  valid: [
    {
      name: 'comment in the fixed code',
      code: dedent`
        testRule({
          fix: true,
          reject: [
            { code: 'a { color: RED; }', fixed: 'a { color: red; }' },
            { code: 'a { color: RED /* c */; }', fixed: 'a { color: red /* c */; }' },
          ],
        });
      `,
    },
    {
      name: 'comment in another `testRule()` of the file',
      code: dedent`
        testRule({ fix: true, reject: [{ code: 'A {}', fixed: 'a {}' }] });
        testRule({ fix: true, reject: [{ code: 'A {} // c', fixed: 'a {} // c' }] });
      `,
    },
    {
      name: 'comment in a template',
      code: 'testRule({ fix: true, reject: [{ code: `A {}`, fixed: css`\n// c\na {}` }] });',
    },
    {
      name: 'rules without a fix',
      code: dedent`
        testRule({ reject: [{ code: 'a {}' }] });
        testRule({ fix: false, reject: [{ code: 'a {}', fixed: 'a {}' }] });
        testRule({ fix, reject: [{ code: 'a {}', fixed: 'a {}' }] });
      `,
    },
    {
      name: 'nothing that can be fixed',
      code: dedent`
        testRule({ fix: true, accept: [{ code: 'a {}' }] });
        testRule({
          fix: true,
          reject: [{ code: 'a {}', unfixable: true }, { code: 'a {}', fixed: 'a {}', unfixable: true }],
        });
      `,
    },
    ...[
      '[{ code: "A {}", fixed: "a {}" }, ...cases]',
      '[{ code: "A {}", fixed: "a {}" }, shared]',
      '[{ code: "A {}", fixed: "a {}" }, { ...shared }]',
      '[{ code: "A {}", fixed: "a {}" }, { code: "B {}", fixed }]',
      '[{ code: "A {}", fixed: `a {} ${rest}` }]',
      'cases',
    ].map((reject) => ({
      name: `cases which cannot be resolved: ${reject}`,
      code: dedent`
        testRule({ fix: true, reject: [{ code: 'A {}', fixed: 'a {}' }] });
        testRule({ fix: true, reject: ${reject} });
      `,
    })),
    {
      name: 'spread schema',
      code: dedent`
        testRule({ fix: true, reject: [{ code: 'A {}', fixed: 'a {}' }] });
        testRule({ ...shared, fix: true });
      `,
    },
    {
      name: 'other functions',
      code: 'run({ fix: true, reject: [{ code: "A {}", fixed: "a {}" }] });',
    },
  ],
  invalid: [
    {
      name: 'no comment in any fixed code, reported once',
      code: dedent`
        testRule({
          fix: true,
          accept: [{ code: 'a {} /* c */' }],
          reject: [{ code: 'A {}', fixed: 'a {}' }],
        });
        testRule({ fix: true, reject: [{ code: 'B {}', fixed: 'b {}' }] });
      `,
      errors: [{ messageId: 'missingComment', line: 2, column: 3 }],
    },
    {
      name: 'comment which the fix removes',
      code: 'testRule({ fix: true, reject: [{ code: "A /* c */ {}", fixed: "a {}" }] });',
      errors: [{ messageId: 'missingComment' }],
    },
    {
      name: 'comment only where nothing is fixed',
      code: dedent`
        testRule({
          fix: true,
          reject: [
            { code: 'A {}', fixed: 'a {}' },
            { code: 'a {} /* c */', fixed: 'a {} /* c */', unfixable: true },
          ],
        });
      `,
      errors: [{ messageId: 'missingComment' }],
    },
    {
      name: 'slashes of a URL',
      code: 'testRule({ fix: true, reject: [{ code: "A", fixed: "a { b: url(//c.d) url(https://e.f) }" }] });',
      errors: [{ messageId: 'missingComment' }],
    },
  ],
});
