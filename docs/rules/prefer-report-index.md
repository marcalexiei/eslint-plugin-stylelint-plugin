# stylelint-plugin/prefer-report-index

📝 Prefer `index` and `endIndex` over `word` in `report()` calls.

⚠️ This rule _warns_ in the ✅ `recommended` config.

<!-- end auto-generated rule header -->

`word` reports its **first** occurrence in the text of the node, wherever that is.
In `@mixin mix() {}`, the word `mix` is found inside `@mixin`.

## Rule Details

Examples of **incorrect** code for this rule:

```js
stylelint.utils.report({
  message: messages.rejected,
  node: decl,
  word: functionName,
  result,
  ruleName,
});
```

Examples of **correct** code for this rule:

```js
const index = declarationValueIndex(decl) + functionNode.sourceIndex;

stylelint.utils.report({
  message: messages.rejected,
  node: decl,
  index,
  endIndex: index + functionName.length,
  result,
  ruleName,
});
```

Two words are allowed, because the node always starts with them:

```js
stylelint.utils.report({ node: decl, word: decl.prop /* … */ });
stylelint.utils.report({ node: atRule, word: `@${atRule.name}` /* … */ });
```

## When Not To Use It

Other words can be safe too, for example the whole selector of a rule.
The `recommended` config reports this rule as a warning for that reason.
