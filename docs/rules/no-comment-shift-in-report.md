# stylelint-plugin/no-comment-shift-in-report

📝 Disallow reported positions that are shifted by the comments before them.

💼 This rule is enabled in the ✅ `recommended` config.

<!-- end auto-generated rule header -->

## Rule Details

Reports the `value` of a declaration, the `params` of an at-rule or the `selector` of a rule when a position passed to `report()` depends on it:

- it is parsed, and `index` is a position found in it.
  The text can also be passed to a local function which parses it
- its `length` is part of `endIndex`

A function is a parser when its name contains `parse` or `tokenize`, like `valueParser`, or starts with `find` and a capital letter, like `findFontFamily`.

It is not reported when the raw text of the node is used:

- by accessing it, for example with `decl.raws.value`
- by passing the node to a function named `getDeclarationValue`, `getAtRuleParams` or `getRuleSelector`

## Why?

PostCSS strips comments from these three fields, but `index` counts from the start of the source of the node.
Every position after a comment is too low by the length of that comment:

```css
a {
  border: 1px /* c */ solid red;
}
/*                     ^^^ reported instead of `red` */
```

## Examples

### ❌ Invalid

```js
root.walkDecls((decl) => {
  valueParser(decl.value).walk((node) => {
    const index = declarationValueIndex(decl) + node.sourceIndex;

    report({ node: decl, index, endIndex: index + node.value.length /* … */ });
  });
});
```

### ✅ Valid

```js
root.walkDecls((decl) => {
  valueParser(getDeclarationValue(decl)).walk((node) => {
    const index = declarationValueIndex(decl) + node.sourceIndex;

    report({ node: decl, index, endIndex: index + node.value.length /* … */ });
  });
});

function getDeclarationValue(decl) {
  const raw = decl.raws.value;

  return raw?.value === decl.value ? raw.raw : decl.value;
}
```

## Limitations

- A field which is parsed is only checked when its node is the parameter of a function, not the variable of a loop.
- When a local function parses the text, `report()` must be called inside that function.
- Positions found without a parser, for example with `decl.value.indexOf()`, are not checked.
- A field which is passed to a function of another file, and parsed there, is not checked unless the function is named like a parser.

## Further Reading

- [PostCSS: `Declaration#raws`](https://postcss.org/api/#declaration-raws)
- [Stylelint: `stylelint.utils.report`](https://stylelint.io/developer-guide/plugins#stylelintutilsreport)
