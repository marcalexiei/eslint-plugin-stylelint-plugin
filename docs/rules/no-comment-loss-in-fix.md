# stylelint-plugin/no-comment-loss-in-fix

📝 Disallow fixes that remove the comments inside values, params and selectors.

💼 This rule is enabled in the ✅ `recommended` config.

<!-- end auto-generated rule header -->

PostCSS strips comments from the `value` of declarations, the `params` of at-rules and the `selector` of rules.
The original text is kept in `raws`, and ignored once the field changes. A fix based on the field removes the comments:

<!-- prettier-ignore -->
```scss
@mixin foo ($a /* the first */, $b) {}
/* becomes */
@mixin foo($a , $b) {}
```

## Rule Details

Examples of **incorrect** code for this rule:

```js
root.walkDecls((decl) => {
  const fix = () => {
    decl.value = decl.value.toLowerCase();
  };
});
```

Examples of **correct** code for this rule:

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

## How It Works

An assignment is reported in the callback of `walkDecls()`, `walkAtRules()` or `walkRules()`, and in functions whose name starts with `fix`.

It is not reported when the raw text of the node is used:

- by accessing it, for example with `decl.raws.value`
- by passing the node to a function named `getDeclarationValue`, `getAtRuleParams` or `getRuleSelector`

Replacing a whole node, for example with `atRule.replaceWith()`, is not checked.
