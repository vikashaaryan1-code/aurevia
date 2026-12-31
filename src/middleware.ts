import { NextRequest, NextResponse } from "next/server";

const PUBLIC_EXACT_PATHS = new Set([
  "/",
  "/login",
  "/register",
  "/subscribe",
  "/pricing",
  "/about",
  "/founder",
  "/leadership",
  "/contact",
  "/privacy",
  "/terms",
  "/compliance-public",
  "/verify-batch",
  "/directory",
  "/patient",
  "/knowledge",
]);

const PUBLIC_PREFIXES = ["/verify/", "/onboard/", "/explore/", "/images/", "/_next/"];

function isPublicPage(pathname: string): boolean {
  if (PUBLIC_EXACT_PATHS.has(pathname)) return true;
  if (PUBLIC_PREFIXES.some((prefix) => pathname.startsWith(prefix))) return true;
  if (/\.(png|jpg|jpeg|webp|svg|ico|txt|xml|js|webmanifest|css|woff2?)$/i.test(pathname)) {
    return true;
  }
  return false;
}

/**
 * Propagate correlation request_id across APIs AND block unauthenticated direct entry
 * from the landing page into dashboards/service portals (redirecting to /login).
 */
export function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;

  if (pathname.startsWith("/api/")) {
    const incomingId = req.headers.get("x-request-id");
    const requestId =
      incomingId && /^[a-zA-Z0-9_-]{4,64}$/.test(incomingId)
        ? incomingId
        : `req_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;

    const requestHeaders = new Headers(req.headers);
    requestHeaders.set("x-request-id", requestId);

    const response = NextResponse.next({
      request: { headers: requestHeaders },
    });
    response.headers.set("X-Request-Id", requestId);
    return response;
  }

  if (!isPublicPage(pathname)) {
    const hasSession = Boolean(req.cookies.get("adph_session")?.value);
    if (!hasSession) {
      const loginUrl = new URL("/login", req.url);
      loginUrl.searchParams.set("next", `${pathname}${search}`);
      return NextResponse.redirect(loginUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
