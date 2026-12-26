# stylelint-plugin/require-test-positions

📝 Require the start and end positions of the problems expected by `testRule()`.

<!-- end auto-generated rule header -->

## Rule Details

Reports a `reject` case of `testRule()` without `line`, `column`, `endLine` or `endColumn`.
When a case has `warnings`, each of them is checked instead.

A case with a spread is ignored, since any position could come from it.

## Why?

`testRule()` only checks the positions that a test case contains.
A rule that highlights the wrong text passes its tests when they are missing.

## Examples

### ❌ Invalid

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

### ✅ Valid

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

## When Not To Use It

This rule is not in the `recommended` config, since it reports most test cases of a plugin that never checked the end positions.

## Further Reading

- [`jest-preset-stylelint`](https://github.com/stylelint/jest-preset-stylelint)
