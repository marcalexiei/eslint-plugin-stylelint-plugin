# stylelint-plugin/no-replace-in-fix

📝 Disallow fixes that search the whole value, params or selector for the problem.

⚠️ This rule _warns_ in the ✅ `recommended` config.

<!-- end auto-generated rule header -->

## Rule Details

Reports `replace()` and `replaceAll()` inside a fix when they are called on the whole `value` of a declaration, `params` of an at-rule or `selector` of a rule.
The result of `getDeclarationValue()`, `getAtRuleParams()` or `getRuleSelector()` is checked as well.

A regular expression that starts with `^` is allowed, since it can only match in one place.

A call is inside a fix when one of the functions around it has a name that starts with `fix`.

## Why?

The rule has already found the problem, but `replace()` searches the text again.
It can change another match, or more than the match:

<!-- prettier-ignore -->
```scss
/* decl.value.replace(/unquote\((.*)\)/, '$1') */
a { b: unquote(foo) fn(bar); }
/* becomes */
a { b: foo) fn(bar; }

/* decl.value.replace(/vw(?![a-z])/gi, 'vi') */
a { width: calc(10vw + var(--gap-vw)); }
/* becomes */
a { width: calc(10vi + var(--gap-vi)); }
```

## Examples

### ❌ Invalid

```js
root.walkDecls((decl) => {
  valueParser(decl.value).walk((node) => {
    const fix = () => {
      decl.value = decl.value.replace(node.value, node.value.toLowerCase());
    };
  });
});
```

### ✅ Valid

```js
root.walkDecls((decl) => {
  const parsedValue = valueParser(getDeclarationValue(decl));

  parsedValue.walk((node) => {
    const fix = () => {
      node.value = node.value.toLowerCase();
      decl.value = parsedValue.toString();
    };
  });
});
```

## Limitations

- A pattern that can only match the reported problem is reported too. The `recommended` config reports this rule as a warning for that reason.
- Text which is first changed by another method, as in `decl.value.trim().replace()`, is not checked.

## Further Reading

- [`postcss-value-parser`](https://github.com/TrySound/postcss-value-parser)
- [`postcss-selector-parser`](https://github.com/postcss/postcss-selector-parser)
