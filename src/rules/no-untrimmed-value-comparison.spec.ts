import { RuleTester } from '@typescript-eslint/rule-tester';
import dedent from 'dedent';

import { noUntrimmedValueComparison } from './no-untrimmed-value-comparison.js';

const ruleTester = new RuleTester();

/** A parameter named `decl` is taken as a declaration. */
const inFunction = (code: string): string => `function check(decl, declaration) { ${code} }`;

const errors = [{ messageId: 'untrimmed' }] as const;

ruleTester.run(noUntrimmedValueComparison.name, noUntrimmedValueComparison, {
  valid: [
    {
      name: 'constants made from each other',
      code: 'const a = b.toLowerCase(); const b = a || ""; if (a === "red") {}',
    },
    {
      name: 'constant made from itself',
      code: 'const value = value.toLowerCase(); if (value === "red") {}',
    },
    {
      name: 'trimmed value',
      code: inFunction(dedent`
        const value = decl.value.trim();
        if (value === 'red' || keywords.has(value) || decl.value.trim().toLowerCase() === 'red') {}
      `),
    },
    {
      name: 'fallbacks which are trimmed, or are not the value itself',
      code: inFunction(dedent`
        const value = (decl.value || '').trim();
        if (value === 'red' || (decl.value && name) === 'red' || (name || decl.value) === 'red') {}
      `),
    },
    {
      name: 'value of something else',
      code: 'if (node.value === "red" || keywords.has(token.value) || value === "red") {}',
    },
    {
      name: 'property',
      code: inFunction(
        'if (decl.prop === "color" || names.has(decl.prop) || getValue() === "red") {}',
      ),
    },
    {
      name: 'comparisons which a space does not change',
      code: inFunction(dedent`
        if (decl.value === '' || decl.value === 'a ' || decl.value === other || decl.value > 'a') {}
        switch (decl.value) { case value: break; default: }
      `),
    },
    {
      name: 'searches inside the value',
      code: inFunction(String.raw`
        decl.value.includes('red');
        decl.value.startsWith('red');
        decl.value.includes(decl.value);
        /^red/.test(decl.value);
        /red\s*$/.test(decl.value);
        /\$/.test(decl.value);
        PATTERN.test(decl.value);
        check(decl.value);
        keywords.has();
        map.value;
      `),
    },
  ],
  invalid: [
    {
      name: 'value with a fallback',
      code: inFunction(dedent`
        const value = declaration.value || '';
        if (decl.value !== value) {}
        keywords.has((decl.value ?? '').toLowerCase());
      `),
      errors: [...errors, ...errors],
    },
    {
      name: 'comparison with a string',
      code: inFunction('if (decl.value === "red") {} if ("red" !== decl.value.toLowerCase()) {}'),
      errors: [{ messageId: 'untrimmed', column: 41, endColumn: 51 }, ...errors],
    },
    {
      name: 'value of a walked declaration',
      code: 'root.walkDecls((node) => { const { value } = node; if (value === "red") {} });',
      errors,
    },
    {
      name: 'raw value in a variable',
      code: 'const value = getDeclarationValue(node); if (value === "red") {}',
      errors,
    },
    {
      name: 'comparison of two values',
      code: inFunction('if (decl.value === other.value || decl.value === declaration.value) {}'),
      errors,
    },
    {
      name: '`switch`',
      code: inFunction('switch (decl.value) { case "red": break; default: }'),
      errors,
    },
    {
      name: 'lookups',
      code: inFunction(
        'keywords.has(decl.value); names.includes(decl.value.toLowerCase()); map[decl.value];',
      ),
      errors: [...errors, ...errors, ...errors],
    },
    {
      name: 'end of the value',
      code: inFunction(dedent`
        const PATTERN = /^(?:red|blue)$/;
        PATTERN.test(decl.value);
        /(red$)/.test(decl.value);
        decl.value.endsWith(')');
      `),
      errors: [...errors, ...errors, ...errors],
    },
    {
      name: 'helpers of Stylelint',
      code: inFunction(
        'optionsMatches(options, "ignoreValues", decl.value); matchesStringOrRegExp(decl.value, list);',
      ),
      errors: [...errors, ...errors],
    },
  ],
});
