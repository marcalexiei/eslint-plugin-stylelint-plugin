/* eslint import-x/no-extraneous-dependencies: ['error', { devDependencies: true }] */
import prettierConfig from '@marcalexiei/prettier-config';
import { format } from 'prettier';

/** @type {import('eslint-doc-generator').GenerateOptions} */
const config = {
  postprocess: (content) => {
    /** @type {import('prettier').Options} */
    const options = { parser: 'markdown', ...prettierConfig };
    return format(content, options);
  },
};

export default config;
