import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

/** Only a quick look, so that a visitor lands on the login page. Every page and action checks the login itself. */
export function proxy(request: NextRequest) {
  if (getSessionCookie(request)) return NextResponse.next();
  return NextResponse.redirect(new URL("/login", request.url));
}

export const config = { matcher: ["/((?!api/auth|login|_next/|favicon.ico|icon).*)"] };
