import { RuleTester } from '@typescript-eslint/rule-tester';
import dedent from 'dedent';

import { requirePrimaryOptionArray } from './require-primary-option-array.js';

const ruleTester = new RuleTester();

const errors = [{ messageId: 'missing', data: { name: 'primary' } }] as const;

ruleTester.run(requirePrimaryOptionArray.name, requirePrimaryOptionArray, {
  valid: [
    {
      name: '`primaryOptionArray`',
      code: dedent`
        const rule = (primary) => (root, result) => { [primary].flat(); };
        rule.primaryOptionArray = true;
      `,
    },
    {
      name: '`primaryOptionArray` in an object',
      code: dedent`
        const rule = (primary) => (root, result) => { [primary].flat(); };
        export default Object.assign(rule, { primaryOptionArray: true });
      `,
    },
    {
      name: 'option which is not a list',
      code: dedent`
        function rule(primary) {
          return (root, result) => {
            const { every } = primary;
            validateOptions(result, ruleName, { actual: primary, possible: [primary] });
            primary(); primary.includes('a'); check(...primary); [primary][0];
          };
        }
      `,
    },
    {
      name: 'secondary options',
      code: 'const rule = (primary, secondary) => (root, result) => { [].concat(secondary.ignore); };',
    },
    {
      name: 'functions which are not rules',
      code: dedent`
        const toList = (value) => [value].flat();
        function run(list) { list.forEach(check); }
        const curry = (list) => (item) => list.map(item);
        const other = (list) => ({ root }) => list.map(root);
        const rule = ({ list }) => (root) => list.map(root);
        const empty = () => (root) => root;
      `,
    },
  ],
  invalid: [
    {
      name: 'option turned into a list',
      code: dedent`
        function rule(primary) {
          const list = [].concat(primary);
          return (root, result) => {};
        }
        rule.ruleName = ruleName;
      `,
      errors: [{ ...errors[0], line: 2, column: 26 }],
    },
    {
      name: 'option turned into a list inside the rule',
      code: 'const rule = (primary) => (root, result) => { new Set([primary].flat()); };',
      errors,
    },
    {
      name: 'option checked with `Array.isArray()`',
      code: 'const rule = function (primary) { return (root) => Array.isArray(primary); };',
      errors,
    },
    {
      name: 'option used as a list, reported once',
      code: 'const rule = (primary) => (root) => { primary.map(check); for (const item of primary) {} };',
      errors,
    },
    {
      name: 'iterated option',
      code: 'const rule = (primary) => (root) => { for (const item of primary) {} };',
      errors,
    },
    {
      name: 'spread option',
      code: 'const rule = (primary) => (postcssRoot) => { [...primary]; };',
      errors,
    },
  ],
});
