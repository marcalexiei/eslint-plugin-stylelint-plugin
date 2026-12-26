# stylelint-plugin/require-test-positions

📝 Require the start and end positions of the problems expected by `testRule()`.

<!-- end auto-generated rule header -->

`testRule()` only checks the positions that a test case contains. A rule that highlights the wrong text passes its tests when they are missing.

## Rule Details

Examples of **incorrect** code for this rule:

```js
testRule({
  ruleName,
  config: [true],
  reject: [
    {
      code: 'a { color: red; }',
      message: messages.rejected,
      line: 1,
      column: 5,
    },
  ],
});
```

Examples of **correct** code for this rule:

```js
testRule({
  ruleName,
  config: [true],
  reject: [
    {
      code: 'a { color: red; }',
      message: messages.rejected,
      line: 1,
      column: 5,
      endLine: 1,
      endColumn: 10,
    },
  ],
});
```

Each item of `warnings` is checked when a test case has them.

## When Not To Use It

This rule is not in the `recommended` config, since it reports most test cases of a plugin that never checked the end positions.
