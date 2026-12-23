import { type QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement, ReactNode } from 'react';

import { ThemeProvider } from '@/components/providers/theme-provider';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { SessionProvider } from '@/lib/auth';
import type { Session } from '@/lib/auth/session';
import { makeQueryClient } from '@/lib/query';

export function testSession(
  permissions: string[] = [],
  options: {
    role?: string;
    isSuperAdmin?: boolean;
    dataScope?: 'all' | 'own_assignments';
    helpGuideEnabled?: boolean;
  } = {},
): Session {
  const role = options.role ?? 'owner';
  const isSuperAdmin = options.isSuperAdmin ?? role === 'owner';
  const dataScope = options.dataScope ?? (role === 'operator' ? 'own_assignments' : 'all');
  const helpGuideEnabled = options.helpGuideEnabled ?? true;
  return {
    user: {
      id: 'u1',
      username: 'uji',
      fullName: 'Pengguna Uji',
      role,
      isSuperAdmin,
      dataScope,
      helpGuideEnabled,
    },
    mustChangePassword: false,
    permissions: new Set(permissions),
  };
}

/** `makeQueryClient` asli (handler error dan `throwOnError` ikut teruji), tanpa retry. */
export function makeTestQueryClient(): QueryClient {
  const client = makeQueryClient();
  const defaults = client.getDefaultOptions();
  client.setDefaultOptions({ ...defaults, queries: { ...defaults.queries, retry: false } });
  return client;
}

export function renderWithProviders(
  ui: ReactElement,
  {
    session = testSession(),
    queryClient = makeTestQueryClient(),
  }: { session?: Session; queryClient?: QueryClient } = {},
) {
  const source = { load: () => Promise.resolve(session), initial: session };
  function Providers({ children }: { children: ReactNode }) {
    return (
      <ThemeProvider>
        <QueryClientProvider client={queryClient}>
          <SessionProvider source={source} passwordChange={<p>Ganti password sementara</p>}>
            <TooltipProvider>{children}</TooltipProvider>
          </SessionProvider>
          <Toaster />
        </QueryClientProvider>
      </ThemeProvider>
    );
  }
  return { user: userEvent.setup(), queryClient, ...render(ui, { wrapper: Providers }) };
}
