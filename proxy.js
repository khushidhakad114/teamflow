import { NextResponse } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/jwt";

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

const AUTH_ROUTES = ["/login", "/signup"];

export async function proxy(request) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const session = token ? await verifySessionToken(token) : null;

  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
  const isAuthPage = AUTH_ROUTES.includes(pathname);

  if (isProtected && !session) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (isAuthPage && session) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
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
    "/login",
    "/signup",
  ],
};
