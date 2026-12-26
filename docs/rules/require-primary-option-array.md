# stylelint-plugin/require-primary-option-array

📝 Require `primaryOptionArray` when the primary option of a rule can be a list.

💼 This rule is enabled in the ✅ `recommended` config.

<!-- end auto-generated rule header -->

## Rule Details

Reports a rule that uses its primary option as a list, for example with `[primary].flat()` or `primary.map()`,
when nothing in the file sets `primaryOptionArray`.

## Why?

A Stylelint config can be a list with the primary option and the secondary options.
Without `primaryOptionArray`, Stylelint reads every list that way:

```js
// stylelint.config.js
export default {
  rules: {
    // the option is 'random', and 'floor' is ignored without a warning
    'plugin/function-disallowed-list': ['random', 'floor'],
  },
};
```

## Examples

### ❌ Invalid

```js
const rule = (primary) => (root, result) => {
  const disallowedNames = [primary].flat();
};

rule.ruleName = ruleName;
```

### ✅ Valid

```js
const rule = (primary) => (root, result) => {
  const disallowedNames = [primary].flat();
};

rule.ruleName = ruleName;
rule.primaryOptionArray = true;
```

## Limitations

A rule is only recognized as a function that returns another one, whose first parameter is named `root`.

## When Not To Use It

Setting `primaryOptionArray` changes how existing configs are read, so it can be a breaking change for the users of a published rule.

## Further Reading

- [Stylelint: writing plugins](https://stylelint.io/developer-guide/plugins)
