# stylelint-plugin/prefer-message-args

📝 Require message arguments to be passed to `report()` as `messageArgs`.

💼 This rule is enabled in the ✅ `recommended` config.

🔧 This rule is automatically fixable by the [`--fix` CLI option](https://eslint.org/docs/latest/user-guide/command-line-interface#--fix).

<!-- end auto-generated rule header -->

Stylelint users can replace the message or the severity of a problem with a function.
That function receives `messageArgs`: when the message is already built, it receives nothing.

```js
// stylelint.config.js
export default {
  rules: {
    'plugin/no-foo': [
      true,
      { message: (name) => `Do not use ${name}` }, // name is undefined
    ],
  },
};
```

## Rule Details

Examples of **incorrect** code for this rule:

```js
stylelint.utils.report({
  message: messages.rejected(name),
  node,
  result,
  ruleName,
});
```

Examples of **correct** code for this rule:

```js
stylelint.utils.report({
  message: messages.rejected,
  messageArgs: [name],
  node,
  result,
  ruleName,
});
```

A message built in a variable or in a condition is reported, but not fixed.

An object is recognized as messages when it is created by `ruleMessages()`, or when its name ends with `messages`.
