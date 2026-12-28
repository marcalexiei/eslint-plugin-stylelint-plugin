import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { Linter } from 'eslint';
import type { ESLint } from 'eslint';
import { describe, expect, expectTypeOf, it } from 'vitest';

import plugin from './index.js';

const { rules = {} } = plugin as ESLint.Plugin;

const recommendedRules = Object.keys(plugin.configs.recommended.rules);

/** The sorted names of the files in `directory` with `extension`, specs excluded. */
async function getFileNames(directory: string, extension: string): Promise<Array<string>> {
  const files = await fs.readdir(fileURLToPath(new URL(directory, import.meta.url)));

  return files
    .filter((file) => file.endsWith(extension) && !file.includes('.spec'))
    .map((file) => path.basename(file, extension))
    .toSorted();
}

describe('plugin export', async () => {
  const ruleFileNames = await getFileNames('rules', '.ts');

  it('should include all meta', () => {
    expect(plugin.meta.name).toBe('eslint-plugin-stylelint-plugin');
    expect(plugin.meta.version).toBeTypeOf('string');
  });

  it('should register exactly the rules created inside `src/rules` folder', () => {
    expect(Object.keys(rules).toSorted()).toStrictEqual(ruleFileNames);
  });

  it('all rules must have a documentation URL matching their name', () => {
    for (const [ruleName, rule] of Object.entries(rules)) {
      expect(path.basename(rule.meta?.docs?.url ?? '')).toBe(`${ruleName}.md`);
    }
  });

  it('every file inside `docs/rules` must match a registered rule', async () => {
    await expect(getFileNames('../docs/rules', '.md')).resolves.toStrictEqual(ruleFileNames);
  });
});

describe('recommended config', () => {
  it('has correct shape', () => {
    const { recommended } = plugin.configs;
    expect(recommended.name).toBe('eslint-plugin-stylelint-plugin/recommended');
    expect(recommended).toHaveProperty('files', ['**/*.{js,mjs,cjs,jsx,ts,mts,cts,tsx}']);
    expect(recommended.rules).toBeTypeOf('object');
  });

  it('registers the plugin object that is exported', () => {
    expect(plugin.configs.recommended.plugins['stylelint-plugin']).toBe(plugin);
  });

  it('only references registered, non-deprecated rules', () => {
    for (const name of recommendedRules) {
      expect(name).toMatch(/^stylelint-plugin\//);
      const rule = rules[name.replace('stylelint-plugin/', '')];
      expect(rule, `rule \`${name}\` is not registered in the plugin`).toBeDefined();
      expect(rule.meta?.deprecated ?? false).toBe(false);
    }
  });

  it('leaves out only the opt-in rules', () => {
    const optIn = Object.keys(rules).filter(
      (name) => !recommendedRules.includes(`stylelint-plugin/${name}`),
    );
    expect(optIn).toStrictEqual([
      'no-identical-tests',
      'require-comment-in-fix-tests',
      'require-test-positions',
    ]);
  });

  it('has correct type shape', () => {
    expectTypeOf(plugin.configs).toHaveProperty('recommended').toBeObject();

    // Oxlint's `rules` rejects `object` and `undefined`
    expectTypeOf(plugin.configs.recommended.rules).toEqualTypeOf<
      Record<string, 'error' | 'warn'>
    >();

    // keys different from recommended should not be types
    expectTypeOf(plugin.configs).not.toMatchObjectType<{
      otherObject: object;
    }>();

    expect(1).toBe(1);
  });
});

describe('config usage', () => {
  const code = `
import stylelint from 'stylelint';

const { utils } = stylelint;
const ruleName = 'plugin/rule';
const messages = utils.ruleMessages(ruleName, { rejected: (name) => name });

export function rule() {
  return (root, result) => {
    root.walkDecls((decl) => {
      utils.report({
        message: messages.rejected(decl.value),
        node: decl,
        word: decl.value,
        result,
        ruleName,
        fix: () => {
          decl.value = 'a';
        },
      });
    });
  };
}
`;

  it.each(['file.js', 'file.mts', 'file.cts'])('lints %s files', (filename) => {
    const messages = new Linter().verify(code, [plugin.configs.recommended], filename);

    expect(messages.map(({ ruleId, severity }) => [ruleId, severity])).toStrictEqual([
      ['stylelint-plugin/prefer-message-args', 2],
      ['stylelint-plugin/prefer-report-index', 1],
      ['stylelint-plugin/no-comment-loss-in-fix', 2],
    ]);
  });

  it('lets the exported plugin be registered again', () => {
    const messages = new Linter().verify(
      'testRule({ reject: [{ code: "a" }] });',
      [
        plugin.configs.recommended,
        {
          plugins: { 'stylelint-plugin': plugin },
          rules: { 'stylelint-plugin/require-test-positions': 'error' },
        },
      ],
      'file.js',
    );

    expect(messages.map(({ ruleId }) => ruleId)).toStrictEqual([
      'stylelint-plugin/require-test-positions',
    ]);
  });
});
