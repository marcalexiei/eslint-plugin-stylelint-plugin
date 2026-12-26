import { RuleTester } from '@typescript-eslint/rule-tester';
import dedent from 'dedent';

import { noCommentShiftInReport } from './no-comment-shift-in-report.js';

const ruleTester = new RuleTester();

ruleTester.run(noCommentShiftInReport.name, noCommentShiftInReport, {
  valid: [
    {
      name: 'raw value',
      code: dedent`
        root.walkDecls((decl) => {
          valueParser(getDeclarationValue(decl)).walk((node) => {
            report({ node: decl, index: start + node.sourceIndex, message, result, ruleName });
          });
        });
      `,
    },
    {
      name: 'raw value with a fallback',
      code: dedent`
        root.walkDecls((decl) => {
          const { index } = parseValue(decl.raws.value?.raw ?? decl.value);
          report({ node: decl, index: start + index, message, result, ruleName });
        });
      `,
    },
    {
      name: 'value parsed without reporting a position in it',
      code: dedent`
        root.walkDecls((decl) => {
          if (valueParser(decl.value).nodes.length === 0) return;
          const index = declarationValueIndex(decl);
          report({ node: decl, index, message, result, ruleName });
          report({ node: decl, index: 0, message, result, ruleName });
          report({ node: decl, message, result, ruleName });
        });
      `,
    },
    {
      name: 'position reported by another callback',
      code: dedent`
        root.walkDecls((decl) => { valueParser(decl.value); });
        root.walkAtRules((atRule) => {
          report({ node: atRule, index: a + b, message, result, ruleName });
        });
      `,
    },
    {
      name: 'field which PostCSS does not strip',
      code: dedent`
        root.walkDecls((decl) => {
          parse(decl.prop); parse(text); parse(); parse(decl.parent.value);
          report({ node: decl, index: a + b, message, result, ruleName });
        });
      `,
    },
    {
      name: 'value which is not parsed',
      code: dedent`
        root.walkDecls((decl) => {
          if (isStandardSyntaxValue(decl.value) || Number.parseInt(decl.value) || pick()(decl)) return;
          report({ node: decl, index: a + b, message, result, ruleName });
        });
      `,
    },
    {
      name: 'object which is not a PostCSS node',
      code: dedent`
        function check(token) {
          parse(token.value);
          report({ node, index: a + b, message, result, ruleName });
        }
      `,
    },
  ],
  invalid: [
    {
      name: 'position in the value',
      code: dedent`
        root.walkDecls((decl) => {
          valueParser(decl.value).walk((node) => {
            const index = declarationValueIndex(decl) + node.sourceIndex;
            report({ node: decl, index, message, result, ruleName });
          });
        });
      `,
      errors: [
        {
          messageId: 'commentShift',
          data: { name: 'decl', field: 'value' },
          line: 2,
          column: 15,
          endColumn: 25,
        },
      ],
    },
    {
      name: 'destructured value',
      code: dedent`
        root.walkDecls((decl) => {
          const { value: declValue } = decl;
          const { index } = tokenize(declValue)[0];
          report({ node: decl, index, message, result, ruleName });
        });
      `,
      errors: [{ messageId: 'commentShift' }],
    },
    {
      name: 'position reported by a local function which receives the node',
      code: dedent`
        root.walkAtRules((atRule) => {
          valueParser(atRule.params).walk((node) => { check(node, atRule); });
        });
        function check(node, atRule) {
          report({ node: atRule, index: start + node.sourceIndex, message, result, ruleName });
        }
      `,
      errors: [{ messageId: 'commentShift', data: { name: 'atRule', field: 'params' } }],
    },
    {
      name: 'position reported by a local arrow function',
      code: dedent`
        const check = (rule, index) => {
          report({ node: rule, index, message, result, ruleName });
        };
        root.walkRules((rule) => {
          unknown(rule);
          check(rule, parseSelector(rule.selector).first.sourceIndex);
        });
      `,
      errors: [{ messageId: 'commentShift', data: { name: 'rule', field: 'selector' } }],
    },
  ],
});
