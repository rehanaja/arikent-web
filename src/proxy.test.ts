// @vitest-environment node
import { NextRequest } from 'next/server';
import { describe, expect, it, vi } from 'vitest';

import { proxy } from './proxy';

vi.mock('@/lib/auth/mode', () => ({ authMode: 'api', SESSION_COOKIE: 'arikent_sid' }));

const request = (cookie?: string) =>
  new NextRequest('http://localhost/clients?page=2', { headers: cookie ? { cookie } : {} });

describe('proxy', () => {
  it('mengalihkan ke login tanpa cookie sesi', () => {
    expect(proxy(request()).headers.get('location')).toBe(
      'http://localhost/login?next=%2Fclients%3Fpage%3D2',
    );
  });

  it('meneruskan request yang membawa cookie sesi', () => {
    expect(proxy(request('arikent_sid=x')).headers.get('location')).toBeNull();
  });
});
