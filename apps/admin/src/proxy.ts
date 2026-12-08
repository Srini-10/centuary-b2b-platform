import { ROLES } from '@cz/domain';
import { type NextRequest, NextResponse } from 'next/server';
import { routeAllows } from './lib/navigation';
import { cookieNames, SESSION_HEADER, type Session, verifyAccess } from './lib/session';

const LOGIN_PATH = '/login';
const PASSWORD_PATH = '/account/password';
const HOME_PATH = '/dashboard';
const DESIGN_SYSTEM_PATH = '/design-system';

type Names = ReturnType<typeof cookieNames>;

// Renews an expired access cookie on the server so returning users never see the login page flash.
async function refreshSession(request: NextRequest, names: Names): Promise<{ session: Session; setCookies: string[] } | null> {
  const forwarded = request.headers.get('x-forwarded-for');
  const response = await fetch(`${process.env.API_URL}/v1/auth/web/refresh`, {
    method: 'POST',
    headers: {
      cookie: request.headers.get('cookie') ?? '',
      origin: request.nextUrl.origin,
      'x-cz-client': 'admin',
      ...(forwarded ? { 'x-forwarded-for': forwarded } : {}),
    },
  }).catch(() => null);
  if (!response?.ok) return null;
  const setCookies = response.headers.getSetCookie();
  const accessRegex = new RegExp(`^${names.access}=([^;]+)`);
  const access = setCookies.map((c) => accessRegex.exec(c)?.[1]).find(Boolean);
  const session = await verifyAccess(access);
  return session ? { session, setCookies } : null;
}

function applyCookies(request: NextRequest, cookies: readonly string[]) {
  for (const cookie of cookies) {
    const [pair = ''] = cookie.split(';');
    const at = pair.indexOf('=');
    if (at !== -1) {
      request.cookies.set(pair.slice(0, at), pair.slice(at + 1));
    }
  }
}

function isRouteAllowed(pathname: string, session: Session): boolean {
  if (pathname === DESIGN_SYSTEM_PATH) {
    return session.role === 'admin';
  }
  return routeAllows(pathname, ROLES[session.role].nav);
}

function handleLoginRoute(
  request: NextRequest,
  session: Session | null,
  headers: Headers,
  finish: (response: NextResponse) => NextResponse,
): NextResponse {
  if (!session) return finish(NextResponse.next({ request: { headers } }));
  const targetPath = session.mustChangePassword ? PASSWORD_PATH : HOME_PATH;
  return finish(NextResponse.redirect(new URL(targetPath, request.url)));
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const names = cookieNames(request.nextUrl.protocol === 'https:');
  let session = await verifyAccess(request.cookies.get(names.access)?.value);
  let setCookies: string[] = [];
  if (!session && request.cookies.has(names.refresh)) {
    const refreshed = await refreshSession(request, names);
    if (refreshed) {
      ({ session, setCookies } = refreshed);
      applyCookies(request, setCookies);
    }
  }
  const finish = (response: NextResponse) => {
    for (const cookie of setCookies) response.headers.append('set-cookie', cookie);
    return response;
  };
  const headers = new Headers(request.headers);
  headers.delete(SESSION_HEADER);

  if (pathname === LOGIN_PATH) return handleLoginRoute(request, session, headers, finish);
  if (!session) {
    const login = new URL(LOGIN_PATH, request.url);
    if (pathname !== '/') login.searchParams.set('next', pathname + search);
    return NextResponse.redirect(login);
  }
  if (session.mustChangePassword && pathname !== PASSWORD_PATH) return finish(NextResponse.redirect(new URL(PASSWORD_PATH, request.url)));
  if (pathname === '/') return finish(NextResponse.redirect(new URL(HOME_PATH, request.url)));

  // Header values must be Latin-1, and staff names can hold any Unicode, so the session travels percent-encoded.
  headers.set(SESSION_HEADER, encodeURIComponent(JSON.stringify(session)));
  if (!isRouteAllowed(pathname, session)) return finish(NextResponse.rewrite(new URL('/no-access', request.url), { request: { headers } }));
  return finish(NextResponse.next({ request: { headers } }));
}

export const config = {
  matcher: ['/((?!api/|_next/|icon|centuary-tally-connector|Centuary-).*)'],
};
