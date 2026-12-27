# stylelint-plugin/no-stale-raws

📝 Disallow reading a raw text without checking that it is still current.

💼 This rule is enabled in the ✅ `recommended` config.

<!-- end auto-generated rule header -->

## Rule Details

Reports a read of `raws.value.raw`, `raws.params.raw` or `raws.selector.raw`
when the same function does not compare `raws.value.value`, `raws.params.value` or `raws.selector.value` with anything.

A function which reads the same raw text more than once is reported once.

## Why?

PostCSS strips comments from the `value` of a declaration, the `params` of an at-rule and the `selector` of a rule, and keeps the original text in `raws`.
Assigning one of these fields does not update its raw text, which PostCSS then ignores.

A rule which reads that old text after the fix of another rule can miss a problem, report one which is gone, or undo the fix.
Up to Stylelint 18.0, the fix of `value-keyword-case` brings back what the fix of `scss/function-unquote-no-unquoted-strings-inside` removed:

<!-- prettier-ignore -->
```scss
a { display: unquote(BLOCK) /* comment */; }
/* becomes */
a { display: unquote(block) /* comment */; }
/* instead of */
a { display: block; }
```

Stylelint corrected its own helpers in [#9641](https://github.com/stylelint/stylelint/pull/9641).
Later versions also run the rules again after a fix, which hides most of these problems.

## Examples

### ❌ Invalid

```js
function getDeclarationValue(decl) {
  return decl.raws.value?.raw ?? decl.value;
}
```

### ✅ Valid

```js
function getDeclarationValue(decl) {
  const raw = decl.raws.value;

  return raw?.value === decl.value ? raw.raw : decl.value;
}
```

## Limitations

- A comparison made by a helper is not recognized, and the read is reported.
- Code which runs before any fix, such as a custom syntax, is reported too, although its raw text is always current.

## Further Reading

- [PostCSS: `Declaration#raws`](https://postcss.org/api/#declaration-raws)
