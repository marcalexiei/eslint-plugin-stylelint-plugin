# stylelint-plugin/no-comment-loss-in-fix

📝 Disallow fixes that remove the comments inside values, params and selectors.

💼 This rule is enabled in the ✅ `recommended` config.

<!-- end auto-generated rule header -->

## Rule Details

Reports an assignment to the `value` of a declaration, the `params` of an at-rule or the `selector` of a rule
when the raw text of that node is not used.

An assignment is checked in the callback of `walkDecls()`, `walkAtRules()` or `walkRules()`, and in functions whose name starts with `fix`.
The raw text counts as used when:

- it is accessed, for example with `decl.raws.value`
- the node is passed to a function named `getDeclarationValue`, `getAtRuleParams` or `getRuleSelector`

## Why?

PostCSS strips comments from these three fields.
The original text is kept in `raws`, and ignored once the field changes, so a fix based on the field removes the comments:

<!-- prettier-ignore -->
```scss
@mixin foo ($a /* the first */, $b) {}
/* becomes */
@mixin foo($a , $b) {}
```

## Examples

### ❌ Invalid

```js
root.walkDecls((decl) => {
  const fix = () => {
    decl.value = decl.value.toLowerCase();
  };
});
```

### ✅ Valid

```js
root.walkDecls((decl) => {
  const fix = () => {
    decl.value = getDeclarationValue(decl).toLowerCase();
  };
});

function getDeclarationValue(decl) {
  const raw = decl.raws.value;

  return raw?.value === decl.value ? raw.raw : decl.value;
}
```

> [!NOTE]
> Here `decl.value` contains the comments after the fix, and rules that run later will read them.
> Stylelint's own rules avoid that with a setter, which updates `decl.value` without comments and `decl.raws.value.raw` with them.

## Limitations

- Replacing a whole node, for example with `atRule.replaceWith()`, is not checked.
- Raw text read by a helper with another name is not recognized, and the assignment is reported.

## Further Reading

- [PostCSS: `Declaration#raws`](https://postcss.org/api/#declaration-raws)
