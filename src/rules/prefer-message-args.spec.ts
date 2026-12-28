import { RuleTester } from '@typescript-eslint/rule-tester';
import dedent from 'dedent';

import { preferMessageArgs } from './prefer-message-args.js';

const ruleTester = new RuleTester();

ruleTester.run(preferMessageArgs.name, preferMessageArgs, {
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
      name: 'messages returned by a function',
      code: 'utils.report({ message: getMessages().rejected(name), node, result, ruleName });',
    },
    {
      name: 'message which is not declared in the file',
      code: 'utils.report({ message: MESSAGE, node, result, ruleName });',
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
      name: 'multiple lines indented with tabs',
      code: [
        '\tutils.report({',
        '\t\tmessage: messages.rejected(name),',
        '\t\tnode,',
        '\t\tresult,',
        '\t\truleName,',
        '\t});',
      ].join('\n'),
      output: [
        '\tutils.report({',
        '\t\tmessage: messages.rejected,',
        '\t\tmessageArgs: [name],',
        '\t\tnode,',
        '\t\tresult,',
        '\t\truleName,',
        '\t});',
      ].join('\n'),
      errors: [{ messageId: 'preferMessageArgs' }],
    },
    {
      name: 'multiple lines, with the message after the opening brace',
      code: [
        '\tutils.report({ message: messages.rejected(name),',
        '\t\tnode, result, ruleName });',
      ].join('\n'),
      output: [
        '\tutils.report({ message: messages.rejected,',
        `\t${' '.repeat('utils.report({ '.length)}messageArgs: [name],`,
        '\t\tnode, result, ruleName });',
      ].join('\n'),
      errors: [{ messageId: 'preferMessageArgs' }],
    },
    {
      name: 'quoted keys',
      code: 'utils.report({ "message": messages.rejected(name), node, result, "ruleName": ruleName });',
      output:
        'utils.report({ "message": messages.rejected, messageArgs: [name], node, result, "ruleName": ruleName });',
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
    },
  ],
});
