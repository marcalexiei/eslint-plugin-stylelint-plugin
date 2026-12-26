import { describe, expect, it } from 'vitest';

import { getRuleURL } from './meta.js';

describe('getRuleURL', () => {
  it('should provide correct URLs (no hash please)', () => {
    expect(getRuleURL('rule-id-mock')).toBe(
      'https://github.com/marcalexiei/eslint-plugin-stylelint-plugin/blob/HEAD/docs/rules/rule-id-mock.md',
    );
  });
});
