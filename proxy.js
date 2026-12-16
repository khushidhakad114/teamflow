import { NextResponse } from "next/server";

const SESSION_COOKIE = "teamflow_session";

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/projects",
  "/kanban",
  "/tasks",
  "/calendar",
  "/team",
  "/docs",
  "/analytics",
  "/ai",
  "/settings",
];

export function proxy(request) {
  const { pathname } = request.nextUrl;
  const hasSessionCookie = Boolean(request.cookies.get(SESSION_COOKIE)?.value);

  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (isProtected && !hasSessionCookie) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/projects/:path*",
    "/kanban/:path*",
    "/tasks/:path*",
    "/calendar/:path*",
    "/team/:path*",
    "/docs/:path*",
    "/analytics/:path*",
    "/ai/:path*",
    "/settings/:path*",
  ],
};
