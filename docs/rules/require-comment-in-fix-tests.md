# stylelint-plugin/require-comment-in-fix-tests

📝 Require a test which checks that the fix of a rule keeps the comments.

<!-- end auto-generated rule header -->

## Rule Details

Reports a test file when `testRule()` is called with `fix: true` and no `fixed` code contains a comment.
The cases of every `testRule()` in the file count, except those marked as `unfixable`.

A file is ignored when some of its cases cannot be read, for example because they come from a variable.

## Why?

PostCSS strips comments from values, params and selectors, so a fix can easily delete them.
Without a comment in the tests nobody notices: when this rule was written, none of the `stylelint-scss` rules whose fix removes comments had such a test.

## Examples

### ❌ Invalid

```js
testRule({
  ruleName,
  config: ['lower'],
  fix: true,
  reject: [
    {
      code: 'a { color: RED; }',
      fixed: 'a { color: red; }',
      message: messages.expected('RED', 'red'),
    },
  ],
});
```

### ✅ Valid

```js
testRule({
  ruleName,
  config: ['lower'],
  fix: true,
  reject: [
    {
      code: 'a { color: RED /* comment */; }',
      fixed: 'a { color: red /* comment */; }',
      message: messages.expected('RED', 'red'),
    },
  ],
});
```

## Limitations

- Any comment counts, also one the fix could never remove.
- Each file is checked on its own, so a rule whose tests are split over several files needs a comment in each of them.

## When Not To Use It

This rule is not in the `recommended` config, since a report means that a test is missing, not that the fix is wrong.

## Further Reading

- [`no-comment-loss-in-fix`](./no-comment-loss-in-fix.md)
- [`stylelint-test-rule-node`](https://github.com/stylelint/stylelint-test-rule-node)
