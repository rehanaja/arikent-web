import { type NextRequest, NextResponse } from 'next/server';

import { authMode, SESSION_COOKIE } from '@/lib/auth/mode';
import { loginPath } from '@/lib/auth/redirect';

/**
 * Guard awal halaman `(app)`: tanpa cookie sesi langsung ke `/login`. Hanya memeriksa
 * keberadaan cookie; sah atau tidaknya sesi diputuskan API (`SessionProvider`).
 */
export function proxy(request: NextRequest) {
  if (authMode !== 'api' || request.cookies.has(SESSION_COOKIE)) return NextResponse.next();

  const { pathname, search } = request.nextUrl;
  return NextResponse.redirect(new URL(loginPath(`${pathname}${search}`), request.url));
}

export const config = {
  matcher: [
    '/((?!api/|_next/|theme/|icons/|favicon\\.ico$|arikent-logo\\.jpg$|manifest\\.webmanifest$|sw\\.js$|offline(?:/|$)|login(?:/|$)|pemulihan(?:/|$)|ui-demo(?:/|$)).*)',
  ],
};
