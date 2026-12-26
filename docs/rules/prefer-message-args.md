# stylelint-plugin/prefer-message-args

📝 Require message arguments to be passed to `report()` as `messageArgs`.

💼 This rule is enabled in the ✅ `recommended` config.

🔧 This rule is automatically fixable by the [`--fix` CLI option](https://eslint.org/docs/latest/user-guide/command-line-interface#--fix).

<!-- end auto-generated rule header -->

## Rule Details

Reports a `report()` call whose `message` is already built from arguments,
directly, in the branch of a condition or in a variable.

An object is recognized as messages when it is created by `ruleMessages()`, or when its name ends with `messages`.
A message called without arguments is ignored, since there is nothing to pass on.

## Why?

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

## Examples

### ❌ Invalid

```js
stylelint.utils.report({
  message: messages.rejected(name),
  node,
  result,
  ruleName,
});
```

### ✅ Valid

```js
stylelint.utils.report({
  message: messages.rejected,
  messageArgs: [name],
  node,
  result,
  ruleName,
});
```

## Autofix Behavior

Only a message built inside the `report()` call is fixed.
One built in a condition or in a variable is reported without a fix, and so is a call that already has `messageArgs`.

## Further Reading

- [Stylelint: `message`](https://stylelint.io/user-guide/configure#message)
