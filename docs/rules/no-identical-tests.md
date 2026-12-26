# stylelint-plugin/no-identical-tests

📝 Disallow identical test cases in `testRule()`.

🔧 This rule is automatically fixable by the [`--fix` CLI option](https://eslint.org/docs/latest/user-guide/command-line-interface#--fix).

<!-- end auto-generated rule header -->

## Rule Details

Reports a case of `testRule()` that checks the same as an earlier one in the same `accept` or `reject` list.
The format, the order of the properties and the `description` are ignored.

This rule is inspired by [`no-identical-tests`](https://github.com/eslint-community/eslint-plugin-eslint-plugin/blob/main/docs/rules/no-identical-tests.md) of `eslint-plugin-eslint-plugin`,
which does the same for the tests of ESLint rules.

## Why?

A repeated case tests nothing new, and is often a copy that was meant to become a variant.

## Examples

### ❌ Invalid

```js
testRule({
  ruleName,
  config: [true],
  accept: [
    { code: 'a { color: red; }' },
    { code: 'a { color: red; }', description: 'uppercase property' },
  ],
});
```

### ✅ Valid

```js
testRule({
  ruleName,
  config: [true],
  accept: [
    { code: 'a { color: red; }' },
    { code: 'a { COLOR: red; }', description: 'uppercase property' },
  ],
});
```

## Autofix Behavior

The later case is removed, unless a comment would be lost.
Cases with different descriptions are reported without a fix, since one of them probably has the wrong code.

## When Not To Use It

This rule is not in the `recommended` config, since it only applies to tests.

## Further Reading

- [`jest-preset-stylelint`](https://github.com/stylelint/jest-preset-stylelint)
