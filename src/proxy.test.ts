// @vitest-environment node
import { NextRequest } from 'next/server';
import { describe, expect, it, vi } from 'vitest';

import { config, proxy } from './proxy';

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

describe('matcher proxy', () => {
  const matcher = new RegExp(`^${config.matcher[0] ?? ''}$`);

  it.each(['/dashboard', '/clients', '/login-history', '/ui-demo-lain'])('menjaga %s', (path) => {
    expect(matcher.test(path)).toBe(true);
  });

  it.each([
    '/login',
    '/login/',
    '/pemulihan/verifikasi',
    '/ui-demo',
    '/api/v1/auth/me',
    '/_next/static/a.js',
    '/arikent-logo.jpg',
    '/favicon.ico',
    '/manifest.webmanifest',
    '/sw.js',
    '/icons/icon-192.png',
    '/offline',
  ])('melewatkan %s', (path) => {
    expect(matcher.test(path)).toBe(false);
  });
});
