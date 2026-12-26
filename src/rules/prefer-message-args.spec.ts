import typescriptEslintParser from '@typescript-eslint/parser';
import dedent from 'dedent';
import { RuleTester } from 'eslint';

import { preferMessageArgs } from './prefer-message-args.js';

const ruleTester = new RuleTester();

ruleTester.run('prefer-message-args', preferMessageArgs, {
  valid: [
    {
      name: 'message function with `messageArgs`',
      code: 'utils.report({ message: messages.rejected, messageArgs: [name], node, result, ruleName });',
    },
    {
      name: 'message without arguments',
      code: 'utils.report({ message: messages.rejected(), node, result, ruleName });',
    },
    {
      name: 'call unrelated to `ruleMessages()`',
      code: 'utils.report({ message: format.text(name), node, result, ruleName });',
    },
    {
      name: '`report()` of an ESLint rule',
      code: 'context.report({ node, message: messages.rejected(name) });',
    },
    {
      name: 'variable holding a message function',
      code: dedent`
        const message = isFirst ? messages.first : messages.rejected;
        utils.report({ message, messageArgs: [name], node, result, ruleName });
      `,
    },
    {
      name: 'message received as a parameter',
      code: 'function complain(message) { utils.report({ message, node, result, ruleName }); }',
    },
  ],
  invalid: [
    {
      name: 'single line',
      code: 'report({ message: messages.rejected(name), node, result, ruleName });',
      output:
        'report({ message: messages.rejected, messageArgs: [name], node, result, ruleName });',
      errors: [{ messageId: 'preferMessageArgs', column: 19, endColumn: 42 }],
    },
    {
      name: 'multiple lines, with nested calls, comments and a trailing comma',
      code: dedent`
        utils.report({
          result,
          ruleName,
          message: messages.expected(
            String(name), // the name
            [pattern],
          ),
          node
        });
      `,
      output: dedent`
        utils.report({
          result,
          ruleName,
          message: messages.expected,
          messageArgs: [
            String(name), // the name
            [pattern],
          ],
          node
        });
      `,
      errors: [{ messageId: 'preferMessageArgs' }],
    },
    {
      name: 'message picked by a computed key',
      code: 'utils.report({ message: messages[isNever() ? "rejected" : "expected"](name), node, result, ruleName });',
      output:
        'utils.report({ message: messages[isNever() ? "rejected" : "expected"], messageArgs: [name], node, result, ruleName });',
      errors: [{ messageId: 'preferMessageArgs' }],
    },
    {
      name: 'messages object recognized by `ruleMessages()`',
      code: dedent`
        const texts = stylelint.utils.ruleMessages(ruleName, {});
        stylelint.utils.report({ message: texts.rejected(name), node, result, ruleName });
      `,
      output: dedent`
        const texts = stylelint.utils.ruleMessages(ruleName, {});
        stylelint.utils.report({ message: texts.rejected, messageArgs: [name], node, result, ruleName });
      `,
      errors: [{ messageId: 'preferMessageArgs' }],
    },
    {
      name: 'no fix when `messageArgs` already exists',
      code: 'utils.report({ message: messages.rejected(name), messageArgs: [], node, result, ruleName });',
      output: null,
      errors: [{ messageId: 'preferMessageArgs' }],
    },
    {
      name: 'no fix for the branches of a condition',
      code: 'utils.report({ message: a ? messages.rejected(name) : messages.expected, node, result, ruleName });',
      output: null,
      errors: [{ messageId: 'preferMessageArgs', column: 29 }],
    },
    {
      name: 'no fix for a variable',
      code: dedent`
        let message;
        if (a) {
          message = messages.first;
        } else {
          message = messages.expected(node.value, node.type);
        }
        utils.report({ message, node, result, ruleName });
      `,
      output: null,
      errors: [{ messageId: 'preferMessageArgs', line: 5, column: 13 }],
    },
    {
      name: 'TypeScript',
      code: 'utils.report({ message: messages.rejected(name!), node, result, ruleName });',
      output:
        'utils.report({ message: messages.rejected, messageArgs: [name!], node, result, ruleName });',
      errors: [{ messageId: 'preferMessageArgs' }],
      languageOptions: { parser: typescriptEslintParser },
    },
  ],
});
