import path from 'node:path';

import configBase, { disableMaxStatementsConfig } from '@marcalexiei/eslint-config/base';
import configTS from '@marcalexiei/eslint-config/typescript';
import configVitest from '@marcalexiei/eslint-config/vitest';
import { defineConfig, includeIgnoreFile } from 'eslint/config';
import { createTypeScriptImportResolver } from 'eslint-import-resolver-typescript';
import pluginEslintPlugin from 'eslint-plugin-eslint-plugin';
import pluginEslintNode from 'eslint-plugin-n';

export default defineConfig(
  includeIgnoreFile([path.resolve('.gitignore')]),
  {
    ...configBase,
    rules: {
      ...configBase.rules,
      'no-continue': 'off',
      // `import.meta.dirname` is still experimental on Node 20
      'unicorn/prefer-import-meta-properties': 'off',
      // a fixer's guard clauses read better as commented `if` conditions
      'unicorn/prefer-ternary': ['error', 'only-single-line'],
    },
  },
  disableMaxStatementsConfig,
  {
    ...configTS,
    rules: {
      ...configTS.rules,
      '@typescript-eslint/naming-convention': [
        ...configTS.rules['@typescript-eslint/naming-convention'],
        // for rules listeners
        {
          selector: ['objectLiteralProperty', 'objectLiteralMethod'],
          format: ['camelCase', 'PascalCase'],
        },
        {
          selector: ['objectLiteralProperty', 'objectLiteralMethod'],
          modifiers: ['requiresQuotes'],
          format: null,
        },
      ],
    },
  },
  {
    // Published code must load without `eslint` or typescript-eslint installed.
    files: ['src/**/*.ts'],
    ignores: ['**/*.spec.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'eslint',
              allowTypeImports: true,
              message: '`eslint` is an optional peer: import types only.',
            },
          ],
          patterns: [
            {
              regex: '^@typescript-eslint/(?!types$)',
              message:
                'Use the rule types of `src/utils/rule-types.ts`, and `@typescript-eslint/types` for the AST.',
            },
          ],
        },
      ],
    },
  },
  {
    ...configVitest,
    rules: {
      ...configVitest.rules,
      'vitest/require-hook': ['error', { allowedFunctionCalls: ['ruleTester.run'] }],
    },
  },
  {
    // the plugin entry imports every rule
    files: ['src/index.ts'],
    rules: {
      'import-x/max-dependencies': 'off',
    },
  },
  {
    ...pluginEslintPlugin.configs.recommended,
    rules: {
      ...pluginEslintPlugin.configs.recommended.rules,
      // no rule has options yet
      'eslint-plugin/require-meta-default-options': 'off',
    },
  },
  {
    ...pluginEslintNode.configs['flat/recommended-module'],
    rules: {
      ...pluginEslintNode.configs['flat/recommended-module'].rules,
      'n/no-missing-import': 'off', // import plugin already handles this
    },
  },
  {
    files: ['tests-setup/**/*.ts', 'eslint-doc-generator.config.ts'],
    rules: {
      'import-x/no-extraneous-dependencies': ['error', { devDependencies: true }],
    },
  },
  {
    files: ['**/*.spec.ts'],
    rules: {
      // the tested code contains templates
      'no-template-curly-in-string': 'off',
    },
  },
  {
    languageOptions: {
      parserOptions: {
        projectService: { EXPERIMENTAL_backend: 'tsgo' },
        // until the fix is released: https://github.com/typescript-eslint/typescript-eslint/pull/13393
        lib: ['esnext'],
      },
    },
    settings: {
      'import-x/resolver-next': [createTypeScriptImportResolver()],
    },
  },
);
