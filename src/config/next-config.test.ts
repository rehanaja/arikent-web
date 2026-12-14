// @vitest-environment node
import { PHASE_DEVELOPMENT_SERVER, PHASE_PRODUCTION_BUILD } from 'next/constants';
import { afterEach, describe, expect, it, vi } from 'vitest';

async function load(env: Record<string, string>) {
  vi.resetModules();
  vi.stubEnv('API_URL', 'http://localhost:3000');
  vi.stubEnv('NEXT_PUBLIC_AUTH_MODE', '');
  vi.stubEnv('ALLOW_DEV_AUTH_BUILD', '');
  for (const [name, value] of Object.entries(env)) vi.stubEnv(name, value);
  return (await import('../../next.config')).default;
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('mode auth di next.config', () => {
  it('memakai dev saat next dev dan api saat build, lalu menanamnya ke bundle', async () => {
    const config = await load({});

    expect(config(PHASE_DEVELOPMENT_SERVER).env).toEqual({ NEXT_PUBLIC_AUTH_MODE: 'dev' });
    expect(config(PHASE_PRODUCTION_BUILD).env).toEqual({ NEXT_PUBLIC_AUTH_MODE: 'api' });
  });

  it('menolak build production ber-mode dev', async () => {
    const config = await load({ NEXT_PUBLIC_AUTH_MODE: 'dev' });

    expect(() => config(PHASE_PRODUCTION_BUILD)).toThrow('NEXT_PUBLIC_AUTH_MODE=dev ditolak');
  });

  it('mengizinkannya untuk smoke test di folder build terpisah', async () => {
    const config = await load({ NEXT_PUBLIC_AUTH_MODE: 'dev', ALLOW_DEV_AUTH_BUILD: '1' });

    expect(config(PHASE_PRODUCTION_BUILD).distDir).toBe('.next-e2e');
  });
});
