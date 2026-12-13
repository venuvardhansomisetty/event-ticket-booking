import { describe, expect, it } from 'vitest';
import { formatCurrency } from './format';

describe('formatCurrency', () => {
  it('formats amounts in Indian Rupees (₹)', () => {
    expect(formatCurrency(499)).toBe('₹499');
    expect(formatCurrency(1499)).toBe('₹1,499');
    expect(formatCurrency(19.99)).toBe('₹19.99');
  });
});
