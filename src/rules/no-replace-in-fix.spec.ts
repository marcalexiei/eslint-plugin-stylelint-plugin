import { RuleTester } from '@typescript-eslint/rule-tester';
import dedent from 'dedent';

import { noReplaceInFix } from './no-replace-in-fix.js';

const ruleTester = new RuleTester();

/** A `fix` for a walked declaration. */
const inFix = (code: string): string =>
  `root.walkDecls((decl) => { const fix = () => { ${code} }; });`;

const errors = [{ messageId: 'replace' }] as const;

ruleTester.run(noReplaceInFix.name, noReplaceInFix, {
  valid: [
    {
      name: 'fix of the parsed node',
      code: dedent`
        root.walkDecls((decl) => {
          const parsed = valueParser(getDeclarationValue(decl));
          parsed.walk((node) => {
            const fix = () => {
              node.value = node.value.replace(/^0+/, '').replace('A', 'a');
              decl.value = parsed.toString();
            };
          });
        });
      `,
    },
    {
      name: 'match at the start of the text',
      code: inFix(dedent`
        const PATTERN = /^([a-z]+) */i;
        decl.value = decl.value.replace(PATTERN, '$1').replace(/^a/, 'b');
      `),
    },
    {
      name: 'outside of a fix',
      code: 'root.walkDecls((decl) => { const value = decl.value.replace(/a/g, "b"); });',
    },
    {
      name: 'other texts',
      code: inFix(dedent`
        decl.prop = decl.prop.replace('-webkit-', '');
        decl.raws.between = decl.raws.between.replace(/ /g, '');
        getText(decl).replace('a', 'b');
        text.replace('a', 'b');
      `),
    },
    {
      name: 'other methods',
      code: inFix("decl.value = decl.value.trim(); decl.value.replace(); replace('a', 'b');"),
    },
    {
      name: '`replace()` of an ESLint fixer',
      code: 'context.report({ node, fix: (fixer) => fixer.replaceText(node, node.value) });',
    },
  ],
  invalid: [
    {
      name: 'regular expression',
      code: inFix(String.raw`decl.value = decl.value.replace(/unquote\((.*)\)/, '$1');`),
      errors,
    },
    {
      name: 'string which was found before',
      code: dedent`
        root.walkAtRules((atRule) => {
          const { params } = atRule;
          utils.report({
            fix: () => {
              atRule.params = params.replaceAll(match, name);
            },
          });
        });
      `,
      errors: [{ messageId: 'replace', line: 5, column: 23 }],
    },
    {
      name: 'raw text',
      code: 'const fixValue = (decl) => setDeclarationValue(decl, getDeclarationValue(decl).replace(a, b));',
      errors,
    },
    {
      name: 'selector in a function',
      code: 'function fixSelector(rule) { rule.selector = rule.selector.replace(/a$/, "b"); }',
      errors,
    },
    {
      name: 'match at the start of any line',
      code: inFix("decl.value = decl.value.replace(/^a/m, 'b');"),
      errors,
    },
    {
      name: 'chained calls, reported once',
      code: inFix("decl.value = decl.value.replace('a', 'b').replace('c', 'd');"),
      errors,
    },
  ],
});
