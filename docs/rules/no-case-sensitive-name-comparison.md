# stylelint-plugin/no-case-sensitive-name-comparison

📝 Disallow case-sensitive comparisons of property and at-rule names.

💼 This rule is enabled in the ✅ `recommended` config.

<!-- end auto-generated rule header -->

## Rule Details

Reports a comparison that only matches the lowercase name of a property (`decl.prop`) or of an at-rule (`atRule.name`):

- `===`, `!==` and `switch`
- `has()` and `includes()` of a list with such names, or of an imported list
- the first argument of `walkDecls()` and `walkAtRules()`, as a string or as a regular expression without the `i` flag

Names that are case-sensitive are ignored: custom properties, Sass variables and the at-rules of Sass, such as `@include`.
`@import` and `@function` are ignored too, since they exist in both languages.

## Why?

CSS matches the names of properties and at-rules in any case, and PostCSS keeps them as written.
A rule that compares them with a lowercase name misses `@MEDIA`, or reports `FONT: caption` when only `font` is an exception.

## Examples

### ❌ Invalid

```js
if (decl.prop === 'font') {
}

if (ignoredProperties.has(decl.prop)) {
}

root.walkAtRules('media', (atRule) => {});
```

### ✅ Valid

```js
if (decl.prop.toLowerCase() === 'font') {
}

if (ignoredProperties.has(decl.prop.toLowerCase())) {
}

root.walkAtRules(/^media$/i, (atRule) => {});
```

## Limitations

The type of an object is not known: any `prop` or `name` is checked, and an imported list is assumed to have lowercase names.

## When Not To Use It

Disable the rule on a line where the case matters.
For example, `@charset` is only valid in lowercase.

## Further Reading

- [Stylelint: working on rules](https://stylelint.io/contributor-guide/rules), which lists case sensitivity among the edge cases to test
