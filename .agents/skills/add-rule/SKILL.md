---
name: add-rule
description: End-to-end checklist for adding a new ESLint rule to this plugin — rule file, specs, wiring, docs, changeset, and verification. Use whenever creating a new rule.
---

# Adding a rule

Follow this file inventory exactly — `src/index.spec.ts` fails when a wiring step is skipped.

## 0. Check it is worth it

- Find real code it would have caught: a fix in Stylelint's changelog, or a bug in a published plugin.
- Run a draft on Stylelint core and on a plugin, and read the hits. Opt-in or not at all when most are false alarms.

## 1. Name the rule

Follow typescript-eslint's naming (see AGENTS.md **Ecosystem conventions**):

- `prefer-<preferred>-over-<replaced>`, or `prefer-<preferred>` when nothing else could be meant.
- `no-<thing>` for a plain prohibition, `consistent-<thing>` for a style the rule makes uniform, `require-<thing>` for something it demands.

## 2. Rule file

`src/rules/<rule-name>.ts`:

```ts
import { createPluginRule } from '../meta.js';

export const xxx = createPluginRule({
  name: '<rule-name>',
  meta: { type, fixable, docs: { description }, messages, schema: [] },
  defaultOptions: [],
  create(context) {},
});
```

Reach for the helpers in `src/utils/` first: `getReportProblem()` finds the `stylelint.utils.report()` calls.

## 3. Specs

`src/rules/<rule-name>.spec.ts` next to the rule.
`RuleTester` from `@typescript-eslint/rule-tester`, `dedent` for multi-line code, every case has a `name`, fixable rules assert `output`.
Always include a valid case that only looks like Stylelint code, such as the `report()` of an ESLint rule.

## 4. Plugin index wiring

In `src/index.ts`: add the import (alphabetical), add the rule to the `indexRulesByName([...])` list, and to the `recommended` rules when it belongs there.
An opt-in rule goes in the list of `src/index.spec.ts` instead.

## 5. Docs

Run `pnpm build:docs`, which creates the doc stub and updates the README table.
Then fill `docs/rules/<rule-name>.md` following AGENTS.md (“Rule doc layout”), and run it again.

## 6. Changeset

One changeset (`minor`), with a `feat:` summary that names the rule and the behavior it targets.

## 7. Verify

```bash
pnpm validate
```
