import { RuleTester } from '@typescript-eslint/rule-tester';
import dedent from 'dedent';

import { noStaleRaws } from './no-stale-raws.js';

const ruleTester = new RuleTester();

ruleTester.run(noStaleRaws.name, noStaleRaws, {
  valid: [
    {
      name: 'raw compared through a variable',
      code: dedent`
        function getDeclarationValue(decl) {
          const raw = decl.raws.value;
          return raw && raw.value === decl.value ? raw.raw : decl.value;
        }
      `,
    },
    {
      name: 'raw compared with optional chaining',
      code: dedent`
        const getAtRuleParams = (atRule) =>
          atRule.raws.params?.value === atRule.params ? atRule.raws.params.raw : atRule.params;
      `,
    },
    {
      name: 'raw compared before an early return',
      code: dedent`
        function getRuleSelector(rule) {
          const { raws, selector } = rule;
          if (selector !== raws.selector?.value) return selector;
          return raws.selector.raw;
        }
      `,
    },
    {
      name: 'raw compared after destructuring',
      code: dedent`
        function getText(decl) {
          const { raw, value } = decl.raws.value;
          return value === decl.value ? raw : decl.value;
        }
      `,
    },
    {
      name: 'raw compared outside of the callback that reads it',
      code: dedent`
        root.walkDecls((decl) => {
          if (decl.raws.value?.value !== decl.value) return;
          words.forEach((word) => decl.raws.value.raw.includes(word));
        });
      `,
    },
    {
      name: 'written raw',
      code: 'decl.raws.value.raw = value;',
    },
    {
      name: 'raws which belong to no field',
      code: 'read(decl.raws.between, decl.raws.important, comment.raws.text.raw);',
    },
    {
      name: '`raw` of other objects',
      code: 'read(quasi.value.raw, node.selector.raw, String.raw);',
    },
    {
      name: 'variable named `raws` which holds something else',
      code: 'const raws = options.texts; read(raws.value.raw);',
    },
  ],
  invalid: [
    {
      name: 'raw which only has to exist',
      code: dedent`
        function getDeclarationValue(decl) {
          const raws = decl.raws;
          return (raws.value && raws.value.raw) || decl.value;
        }
      `,
      errors: [{ messageId: 'staleRaw', data: { field: 'value' }, line: 3, column: 25 }],
    },
    {
      name: 'optional chaining',
      code: dedent`
        const getAtRuleParams = (atRule) => atRule.raws.params?.raw ?? atRule.params;
        const getRuleSelector = (rule) => {
          const raw = rule?.raws?.selector;
          return raw?.raw ?? rule.selector;
        };
      `,
      errors: [
        { messageId: 'staleRaw', data: { field: 'params' }, line: 1 },
        { messageId: 'staleRaw', data: { field: 'selector' }, line: 4 },
      ],
    },
    {
      name: 'raw read twice in a function',
      code: dedent`
        root.walkRules((rule) => {
          const selector = rule.raws.selector.raw ? rule.raws.selector.raw : rule.selector;
        });
      `,
      errors: [{ messageId: 'staleRaw', line: 2, column: 20 }],
    },
    {
      name: 'destructured raw',
      code: 'const { raw } = decl.raws.value;',
      errors: [{ messageId: 'staleRaw' }],
    },
    {
      name: 'destructured parameter',
      code: 'const hasComment = ({ raws }) => raws.value?.raw.includes("/*");',
      errors: [{ messageId: 'staleRaw' }],
    },
    {
      name: 'comparisons which do not cover the raw',
      code: dedent`
        const isCurrent = (decl) => decl.raws.value.value === decl.value;
        function read(node) {
          if (node.raws.selector.value === node.selector) return node.selector;
          if (node.raws.value.value > node.value) return null;
          return node.raws.value.raw;
        }
      `,
      errors: [{ messageId: 'staleRaw', data: { field: 'value' }, line: 5 }],
    },
  ],
});
