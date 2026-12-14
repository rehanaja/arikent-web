import { afterEach, describe, expect, it, vi } from 'vitest';

async function modeFor(nodeEnv: string, value: string) {
  vi.resetModules();
  vi.stubEnv('NODE_ENV', nodeEnv);
  vi.stubEnv('NEXT_PUBLIC_AUTH_MODE', value);
  return (await import('./mode')).authMode;
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('authMode tanpa next.config', () => {
  it.each([
    ['production', '', 'api'],
    ['development', '', 'dev'],
    ['production', 'dev', 'dev'],
    ['development', 'api', 'api'],
  ])('NODE_ENV=%s, nilai "%s" → %s', async (nodeEnv, value, expected) => {
    await expect(modeFor(nodeEnv, value)).resolves.toBe(expected);
  });
});
