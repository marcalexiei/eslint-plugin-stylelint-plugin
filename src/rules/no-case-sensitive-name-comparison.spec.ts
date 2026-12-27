import { RuleTester } from '@typescript-eslint/rule-tester';
import dedent from 'dedent';

import { noCaseSensitiveNameComparison } from './no-case-sensitive-name-comparison.js';

const ruleTester = new RuleTester();

const errors = [{ messageId: 'caseSensitive' }] as const;

ruleTester.run(noCaseSensitiveNameComparison.name, noCaseSensitiveNameComparison, {
  valid: [
    {
      name: 'lists made from each other',
      code: 'const a = new Set(b); const b = new Set(a); root.walkDecls((decl) => { a.has(decl.prop); });',
    },
    {
      name: 'constant which is its own value',
      code: 'const prop = prop; if (prop === "font") {}',
    },
    {
      name: 'constants which are the value of each other',
      code: 'const a = b; const b = a; if (a === "font") {}',
    },
    {
      name: 'list which contains itself',
      code: 'const names = new Set(names); names.has(decl.prop);',
    },
    {
      name: 'lowercase name',
      code: 'if (decl.prop.toLowerCase() === "font") {}',
    },
    {
      name: 'lowercase name in a variable',
      code: 'const prop = decl.prop.toLowerCase(); if (prop === "font" || names.has(prop)) {}',
    },
    {
      name: 'at-rules of Sass, which are case-sensitive',
      code: dedent`
        if (atRule.name === 'include' || atRule.name === 'import') {}
        root.walkAtRules('mixin', check);
        root.walkAtRules(/^(?:if|else)$/, check);
      `,
    },
    {
      name: 'custom properties and variables of Sass, which are case-sensitive',
      code: dedent`
        if (decl.prop === '--color' || decl.prop === '$color') {}
        root.walkDecls('--color', check);
        root.walkDecls(/^--color/, check);
        root.walkDecls(/^\$color/, check);
      `,
    },
    {
      name: 'filters which match any case',
      code: 'root.walkAtRules(/^media$/i, check); root.walkDecls(/^font$/i, check);',
    },
    {
      name: 'filters without a name',
      code: String.raw`root.walkDecls(check); root.walkDecls(/^\w+$/, check); root.walkDecls(FILTER, check);`,
    },
    {
      name: 'names of something else',
      code: dedent`
        if (error.name === 'CssSyntaxError' || node.type === 'media') {}
        switch (node.name) { case 'Identifier': break; default: }
      `,
    },
    {
      name: 'other operators and calls',
      code: 'decl.prop + "font"; names.add(decl.prop); check(decl.prop); check();',
    },
    {
      name: 'list which is not known, or has no names',
      code: dedent`
        const sassNames = new Set(['include', 'mixin']);
        const empty = new Set();
        function check(atRule, names) {
          return names.has(atRule.name) || sassNames.has(atRule.name) || empty.has(atRule.name);
        }
        options.names.includes(decl.prop);
      `,
    },
  ],
  invalid: [
    {
      name: 'property',
      code: 'if (decl.prop === "font") {}',
      errors: [{ messageId: 'caseSensitive', column: 5, endColumn: 25 }],
    },
    {
      name: 'vendor-prefixed property, with the name first',
      code: 'if ("-webkit-box-orient" !== decl.prop) {}',
      errors,
    },
    {
      name: 'at-rule of CSS',
      code: 'if (node.type === "atrule" && node.name === "page") {}',
      errors,
    },
    {
      name: 'property in a variable',
      code: 'const { prop: name } = decl; const { prop } = decl; name === "font" || prop === "font";',
      errors: [...errors, ...errors],
    },
    {
      name: '`switch`',
      code: 'switch (atRule.name) { case "include": break; case "media": break; default: }',
      errors: [{ messageId: 'caseSensitive', column: 9 }],
    },
    {
      name: 'string filters',
      code: 'root.walkAtRules("media", check); root.walkDecls("font", check);',
      errors: [...errors, ...errors],
    },
    {
      name: 'regular expressions without the `i` flag',
      code: 'root.walkAtRules(/^(?:media|include)$/, check); root.walkDecls(/^font/, check);',
      errors: [...errors, ...errors],
    },
    {
      name: 'lists of names',
      code: dedent`
        const PROPS = new Set(['animation-name']);
        PROPS.has(decl.prop);
        ['font', 'color'].includes(decl.prop);
      `,
      errors: [...errors, ...errors],
    },
    {
      name: 'imported list',
      code: "import { names } from './names.js'; names.has(pseudoClass.name);",
      errors,
    },
  ],
});
