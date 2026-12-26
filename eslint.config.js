import path from 'node:path';

import configBase from '@marcalexiei/eslint-config/base';
import configTS from '@marcalexiei/eslint-config/typescript';
import configVitest from '@marcalexiei/eslint-config/vitest';
import { defineConfig, includeIgnoreFile } from 'eslint/config';
import pluginEslintPlugin from 'eslint-plugin-eslint-plugin';
import pluginEslintNode from 'eslint-plugin-n';

export default defineConfig(
  includeIgnoreFile([path.resolve('.gitignore')]),
  configBase,
  {
    ...configTS,
    rules: {
      ...configTS.rules,
      '@typescript-eslint/naming-convention': [
        ...configTS.rules['@typescript-eslint/naming-convention'],
        // rule names and AST selectors
        {
          selector: ['objectLiteralProperty', 'objectLiteralMethod'],
          format: null,
        },
      ],
    },
  },
  configVitest,
  pluginEslintPlugin.configs.recommended,
  {
    ...pluginEslintNode.configs['flat/recommended-module'],
    rules: {
      ...pluginEslintNode.configs['flat/recommended-module'].rules,
      // types only: there is no `estree` package
      'n/no-missing-import': ['error', { allowModules: ['estree'] }],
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
        projectService: true,
      },
    },
  },
);
