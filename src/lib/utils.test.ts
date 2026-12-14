import { describe, expect, it } from 'vitest';

import { cn } from './utils';

describe('cn', () => {
  it('menggabungkan kelas dan memenangkan kelas Tailwind terakhir', () => {
    expect(cn('p-2', false, 'p-4')).toBe('p-4');
  });
});
