import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import { searchTerm } from './search-term';

const rule = z.string().max(5).optional();

describe('searchTerm', () => {
  it('trims what the API accepts', () => {
    expect(searchTerm(rule, ' abc ')).toBe('abc');
  });

  it.each(['', '   ', 'too long'])('drops %j', (text) => {
    expect(searchTerm(rule, text)).toBeUndefined();
  });
});
