# eslint-plugin-stylelint-plugin

## 0.4.0

### ✨ Features

- Add `no-replace-in-fix` rule, which reports fixes that can change something else than the reported problem ([#20](https://github.com/marcalexiei/eslint-plugin-stylelint-plugin/pull/20) by [@marcalexiei](https://github.com/marcalexiei))

- Find more shifted positions in `no-comment-shift-in-report`, such as `endIndex: index + decl.value.length` ([#21](https://github.com/marcalexiei/eslint-plugin-stylelint-plugin/pull/21) by [@marcalexiei](https://github.com/marcalexiei))

### 🐛 Fixes

- Stop `no-case-sensitive-name-comparison` and `no-untrimmed-value-comparison` crashing on constants which refer to each other ([#22](https://github.com/marcalexiei/eslint-plugin-stylelint-plugin/pull/22) by [@marcalexiei](https://github.com/marcalexiei))

- Check values with a fallback, such as `decl.value || ''`, in `no-untrimmed-value-comparison` ([#18](https://github.com/marcalexiei/eslint-plugin-stylelint-plugin/pull/18) by [@marcalexiei](https://github.com/marcalexiei))

- Keep the indentation of files indented with tabs in the fix of `prefer-message-args` ([#23](https://github.com/marcalexiei/eslint-plugin-stylelint-plugin/pull/23) by [@marcalexiei](https://github.com/marcalexiei))

- Type `configs.recommended.rules` so that an Oxlint config accepts it ([#25](https://github.com/marcalexiei/eslint-plugin-stylelint-plugin/pull/25) by [@marcalexiei](https://github.com/marcalexiei))

## 0.3.0

### ✨ Features

- Add `require-comment-in-fix-tests` rule, which reports fix tests without a comment ([#16](https://github.com/marcalexiei/eslint-plugin-stylelint-plugin/pull/16) by [@marcalexiei](https://github.com/marcalexiei))

- Add `no-stale-raws` rule, which reports raw text that can be outdated after a fix ([#16](https://github.com/marcalexiei/eslint-plugin-stylelint-plugin/pull/16) by [@marcalexiei](https://github.com/marcalexiei))

### 🐛 Fixes

- Say when the raw text can be used in the message of `no-comment-loss-in-fix` ([#16](https://github.com/marcalexiei/eslint-plugin-stylelint-plugin/pull/16) by [@marcalexiei](https://github.com/marcalexiei))

## 0.2.1

### 🐛 Fixes

- Do not crash on a constant which is defined by itself, such as `const a = a` ([#14](https://github.com/marcalexiei/eslint-plugin-stylelint-plugin/pull/14) by [@marcalexiei](https://github.com/marcalexiei))

## 0.2.0

### ✨ Features

- Add the `no-comment-loss-in-fix`, `prefer-message-args`, `prefer-report-index` and `require-test-positions` rules ([`c612b20`](https://github.com/marcalexiei/eslint-plugin-stylelint-plugin/commit/c612b20ff15272f210e67c8f7f7a0dc6a6a4d78d) by [@marcalexiei](https://github.com/marcalexiei))

- Add the `no-identical-tests` rule, which is not in the `recommended` config ([`5c11904`](https://github.com/marcalexiei/eslint-plugin-stylelint-plugin/commit/5c11904dc28c3cabeda110569f4c8d8a9c8abf62) by [@marcalexiei](https://github.com/marcalexiei))

- Add the `no-untrimmed-value-comparison` and `require-primary-option-array` rules ([`8830cf5`](https://github.com/marcalexiei/eslint-plugin-stylelint-plugin/commit/8830cf5fa529920da854e771437e5476dc09d58f) by [@marcalexiei](https://github.com/marcalexiei))

- Add the `no-case-sensitive-name-comparison` and `no-comment-shift-in-report` rules ([`3219c04`](https://github.com/marcalexiei/eslint-plugin-stylelint-plugin/commit/3219c042a880735b97256a9600c7395868db4984) by [@marcalexiei](https://github.com/marcalexiei))
