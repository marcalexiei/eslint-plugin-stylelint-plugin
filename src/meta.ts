import { readFileSync } from 'node:fs';

import type { RuleModule } from './utils/rule-types.js';

const { name, version, repository } = JSON.parse(
  readFileSync(new URL('../package.json', import.meta.url), 'utf8'),
) as { name: string; version: string; repository: { url: string } };

export const PLUGIN_NAME = name;
export const PLUGIN_VERSION = version;

export function getRuleURL(ruleName: string): string {
  return `${repository.url}/blob/HEAD/docs/rules/${ruleName}.md`;
}

/** Adds the docs URL to a rule, and infers its message ids. */
export function createPluginRule<TMessageIds extends string>(
  rule: Readonly<RuleModule<TMessageIds>>,
): RuleModule<TMessageIds> {
  return {
    ...rule,
    meta: { ...rule.meta, docs: { ...rule.meta.docs, url: getRuleURL(rule.name) } },
  };
}
