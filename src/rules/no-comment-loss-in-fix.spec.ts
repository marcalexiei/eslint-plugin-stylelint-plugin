import { RuleTester } from '@typescript-eslint/rule-tester';
import dedent from 'dedent';

import { noCommentLossInFix } from './no-comment-loss-in-fix.js';

const ruleTester = new RuleTester();

ruleTester.run(noCommentLossInFix.name, noCommentLossInFix, {
  valid: [
    {
      name: 'setter which handles the raw value',
      code: dedent`
        function setDeclarationValue(decl, value) {
          if (decl.raws.value) {
            decl.raws.value.raw = value;
          } else {
            decl.value = value;
          }
        }
      `,
    },
    {
      name: 'fix which handles the raw value',
      code: dedent`
        root.walkDecls((decl) => {
          const fix = () => {
            decl.value = clean(value);
            decl.raws.value = { value: decl.value, raw: value };
          };
        });
      `,
    },
    {
      name: 'raws in a variable',
      code: dedent`
        root.walkDecls((decl) => {
          const raws = decl.raws;
          decl.value = clean(raws.value?.raw);
        });
      `,
    },
    {
      name: 'destructured raws',
      code: dedent`
        root.walkDecls((decl) => {
          const { raws } = decl;
          decl.value = clean(raws.value?.raw);
        });
      `,
    },
    {
      name: 'fix which starts from the raw value',
      code: dedent`
        root.walkDecls((decl) => {
          const fix = () => {
            decl.value = getDeclarationValue(decl).toLowerCase();
          };
        });
      `,
    },
    {
      name: 'fix delegated to a setter',
      code: dedent`
        root.walkAtRules((atRule) => {
          const fix = () => { setAtRuleParams(atRule, params); };
        });
      `,
    },
    {
      name: 'node of a value parser',
      code: dedent`
        root.walkDecls((decl) => {
          const fix = () => {
            valueParser(decl.value).walk((node) => { node.value = 'a'; });
          };
        });
      `,
    },
    {
      name: 'fields without comments',
      code: dedent`
        root.walkDecls((decl) => {
          const fix = () => { decl.prop = 'color'; decl.raws.between = ':'; };
        });
      `,
    },
    {
      name: 'unrelated object outside a fix',
      code: 'function build(options) { options.params = []; options.value = 1; }',
    },
    {
      name: 'second parameter of a callback',
      code: 'root.walkDecls((decl, index) => { index.value = 1; });',
    },
    {
      name: 'callback of an unknown method',
      code: 'root[method]((node) => { node.value = "a"; }); pick()((node) => { node.value = "a"; });',
    },
    {
      name: 'variable which is not a node',
      code: 'const fix = () => { let value; value = 1; };',
    },
  ],
  invalid: [
    {
      name: 'value of a walked declaration',
      code: dedent`
        root.walkDecls(/^color$/, (d) => {
          const fix = () => {
            d.value = d.value.toLowerCase();
          };
        });
      `,
      errors: [
        {
          messageId: 'commentLoss',
          data: { name: 'd', field: 'value' },
          line: 3,
          column: 5,
        },
      ],
    },
    {
      name: 'node passed to an unrelated function',
      code: 'root.walkDecls((decl) => { check(decl); decl.value = "a"; });',
      errors: [{ messageId: 'commentLoss' }],
    },
    {
      name: 'params of a walked at-rule, appended',
      code: 'root.walkAtRules((atRule) => { atRule.params += " a"; });',
      errors: [
        {
          messageId: 'commentLoss',
          data: { name: 'atRule', field: 'params' },
        },
      ],
    },
    {
      name: 'callback declared elsewhere',
      code: dedent`
        root.walkRules(check);
        function check(node) { node.selector = 'a'; }
      `,
      errors: [{ messageId: 'commentLoss' }],
    },
    {
      name: 'callback in a variable',
      code: dedent`
        const check = (node) => { node.selector = 'a'; };
        root.walkRules(check);
      `,
      errors: [{ messageId: 'commentLoss' }],
    },
    {
      name: 'node which is not walked, in a fix',
      code: dedent`
        function check(ruleNode) {
          const fix = () => {
            ruleNode.selector = 'a';
            ruleNode.raws.semicolon = true;
          };
        }
      `,
      errors: [{ messageId: 'commentLoss' }],
    },
    {
      name: 'node in a variable, passed to an unknown function',
      code: dedent`
        const decl = rule.first;
        pick()(decl);
        const fix = () => { decl.value = 'a'; };
      `,
      errors: [{ messageId: 'commentLoss' }],
    },
    {
      name: 'declaration recognized by its `prop`',
      code: dedent`
        function check(node) {
          const name = node.prop;
          report({ fix: () => { node.value = 'a'; } });
        }
      `,
      errors: [{ messageId: 'commentLoss' }],
    },
    {
      name: '`fix()` as a method and as a named function',
      code: dedent`
        function check(decl) {
          report({ fix() { decl.value = 'a'; } });
          function fixValue() { decl.value = 'b'; }
        }
      `,
      errors: [{ messageId: 'commentLoss' }, { messageId: 'commentLoss' }],
    },
  ],
});
