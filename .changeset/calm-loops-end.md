---
'eslint-plugin-stylelint-plugin': patch
---

fix: do not crash on a constant which is defined by itself, such as `const a = a`
