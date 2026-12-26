# stylelint-plugin/no-untrimmed-value-comparison

📝 Disallow comparing the value of a declaration without trimming it.

💼 This rule is enabled in the ✅ `recommended` config.

<!-- end auto-generated rule header -->

## Rule Details

Reports the whole `value` of a declaration, or the result of `getDeclarationValue()`, in a comparison that a space at its end changes:

- `===`, `!==` and `switch`
- `has()`, `includes()`, `get()`, `indexOf()` and `object[value]`
- `endsWith()`, and `test()` of a regular expression that ends with `$`
- the helpers `matchesStringOrRegExp()`, `optionsMatches()` and `optionsMatchesEntry()`

## Why?

PostCSS strips the comment at the end of a value, but keeps the space before it:

```css
a {
  color: red /* brand */;
}
/* decl.value is "red " */
```

This only happens before a semicolon or `!important`, so it is easy to miss.
A rule that looks for `red` does not find it, or reports a value that is allowed.

## Examples

### ❌ Invalid

```js
root.walkDecls((decl) => {
  if (decl.value === 'red') {
  }

  if (keywords.has(decl.value.toLowerCase())) {
  }
});
```

### ✅ Valid

```js
root.walkDecls((decl) => {
  const value = decl.value.trim();

  if (value === 'red') {
  }

  if (keywords.has(value.toLowerCase())) {
  }
});
```

## Limitations

- `trim()` does not remove the comments of a raw value, which `getDeclarationValue()` returns. Compare `decl.value` instead.
- A value which is passed to another function, and compared there, is not checked.

## Further Reading

- [PostCSS: `Declaration#raws`](https://postcss.org/api/#declaration-raws)
