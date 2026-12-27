import { RuleTester } from '@typescript-eslint/rule-tester';
import dedent from 'dedent';

import { noCommentShiftInReport } from './no-comment-shift-in-report.js';

const ruleTester = new RuleTester();

ruleTester.run(noCommentShiftInReport.name, noCommentShiftInReport, {
  valid: [
    {
      name: 'constants made from each other',
      code: dedent`
        const start = end - 1;
        const end = start + 1;
        report({ node, index: start, endIndex: end, message, result, ruleName });
      `,
    },
    {
      name: 'function whose name only begins like a finder',
      code: dedent`
        root.walkDecls((decl) => {
          const { offset } = finder(decl.value);
          report({ node: decl, index: start + offset, message, result, ruleName });
        });
      `,
    },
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
    {
      name: 'length of the raw value, or of something else',
      code: dedent`
        root.walkDecls((decl) => {
          const value = getDeclarationValue(decl);
          report({ node: decl, index, endIndex: index + value.length, message, result, ruleName });
        });
        root.walkDecls((decl) => {
          report({ node: decl, index: 0, endIndex: decl.prop.length, message, result, ruleName });
          report({ node: decl, index: 0, endIndex: getEnd(decl.value), message, result, ruleName });
          log(decl.value.length);
        });
      `,
    },
    {
      name: 'value which a local function parses without reporting a position in it',
      code: dedent`
        function isKeyword(value) { return valueParser(value).nodes.length === 1; }
        root.walkDecls((decl) => {
          if (isKeyword(decl.value) || [decl.value].some(isKeyword)) return;
          report({ node: decl, index: start + offset, message, result, ruleName });
        });
      `,
    },
    {
      name: 'raw value passed to a local function',
      code: dedent`
        const check = (node, value) => {
          valueParser(value).walk(({ sourceIndex }) => {
            report({ node, index: start + sourceIndex, message, result, ruleName });
          });
        };
        root.walkDecls((decl) => { check(decl, getDeclarationValue(decl)); check(decl); });
      `,
    },
    {
      name: 'parsers which receive other texts',
      code: dedent`
        root.walkDecls((decl) => {
          tokenize({ css: decl.prop }); tokenize({ text: decl.value }); decls.find(decl.value);
          report({ node: decl, index: a + b, message, result, ruleName });
        });
        [].map(({ value }) => {
          parse(value);
          report({ node, index: a + b, message, result, ruleName });
        });
      `,
    },
  ],
  invalid: [
    {
      name: 'length used by two reports',
      code: dedent`
        root.walkDecls((decl) => {
          const endIndex = decl.value.length;
          report({ node: decl, index: 0, endIndex, message, result, ruleName });
          report({ node: decl, index: 0, endIndex, message, result, ruleName });
        });
      `,
      errors: [{ messageId: 'commentShift' }],
    },
    {
      name: 'value parsed twice by a local function',
      code: dedent`
        function check(node, value) {
          tokenize(value);
          valueParser(value).walk(({ sourceIndex }) => {
            report({ node, index: start + sourceIndex, message, result, ruleName });
          });
        }
        root.walkDecls((decl) => { check(decl, decl.value); });
      `,
      errors: [{ messageId: 'commentShift' }],
    },
    {
      name: 'length of the value',
      code: dedent`
        root.walkDecls((decl) => {
          const { value } = decl;
          const index = declarationValueIndex(decl);
          const endIndex = index + value.length;
          report({ node: decl, index, endIndex, message, result, ruleName });
        });
        root.walkRules((rule) => {
          report({ node: rule, index: 0, endIndex: rule.selector.length, message, result, ruleName });
        });
      `,
      errors: [
        { messageId: 'commentShift', data: { name: 'decl', field: 'value' }, line: 4, column: 28 },
        { messageId: 'commentShift', data: { name: 'rule', field: 'selector' }, line: 8 },
      ],
    },
    {
      name: 'length of a parsed value, reported once',
      code: dedent`
        root.walkDecls((decl) => {
          const index = start + valueParser(decl.value).nodes[0].sourceIndex;
          report({ node: decl, index, endIndex: start + decl.value.length, message, result, ruleName });
        });
      `,
      errors: [{ messageId: 'commentShift', line: 2 }],
    },
    {
      name: 'value passed to a local function which parses it',
      code: dedent`
        function check(node, value, getIndex) {
          value = value.replaceAll('*', ',');
          valueParser(value).walk(({ sourceIndex }) => {
            report({ node, index: getIndex(node) + sourceIndex, message, result, ruleName });
          });
        }
        root.walkDecls((decl) => check(decl, decl.value, declarationValueIndex));
        root.walkAtRules((atRule) => { check(atRule, atRule.params, atRuleParamIndex); });
      `,
      errors: [
        { messageId: 'commentShift', data: { name: 'decl', field: 'value' }, line: 7, column: 38 },
        { messageId: 'commentShift', data: { name: 'atRule', field: 'params' }, line: 8 },
      ],
    },
    {
      name: 'value in the options of a tokenizer',
      code: dedent`
        root.walkDecls((decl) => {
          const [token] = tokenize({ css: decl.value });
          report({ node: decl, index: start + token[2], message, result, ruleName });
        });
      `,
      errors: [{ messageId: 'commentShift' }],
    },
    {
      name: 'value searched by a helper',
      code: dedent`
        root.walkDecls((decl) => {
          for (const { sourceIndex } of findFontFamily(decl.value)) {
            report({ node: decl, index: start + sourceIndex, message, result, ruleName });
          }
        });
      `,
      errors: [{ messageId: 'commentShift' }],
    },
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
