import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE, STORE_COOKIE } from "@/lib/cookies";
import type { Session } from "@/lib/types";

const PUBLIC_PATHS = ["/login", "/ui-preview"];

// Refresh when the access token is within this many seconds of expiring.
const REFRESH_MARGIN_SECONDS = 60;

function isPublic(pathname: string): boolean {
  return PUBLIC_PATHS.some(
    (publicPath) =>
      pathname === publicPath || pathname.startsWith(`${publicPath}/`),
  );
}

function parseSession(raw: string | undefined): Session | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Session;
  } catch {
    return null;
  }
}

export default async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (isPublic(pathname)) {
    return NextResponse.next();
  }

  const session = parseSession(request.cookies.get(SESSION_COOKIE)?.value);
  if (!session) {
    const loginUrl = new URL("/login", request.url);
    return NextResponse.redirect(loginUrl);
  }

  const nowSeconds = Math.floor(Date.now() / 1000);
  if (session.expires - REFRESH_MARGIN_SECONDS > nowSeconds) {
    if (pathname === "/select-store") return NextResponse.next();
    // Require a selected store for the app itself.
    if (!request.cookies.get(STORE_COOKIE)?.value) {
      return NextResponse.redirect(new URL("/select-store", request.url));
    }
    return NextResponse.next();
  }

  // Access token expired (or about to): try a refresh, otherwise re-login.
  if (session.refreshToken) {
    const host = process.env.EPCC_ENDPOINT_URL!;
    const baseUrl = host.startsWith("http") ? host : `https://${host}`;
    try {
      const res = await fetch(`${baseUrl}/oauth/access_token`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "refresh_token",
          refresh_token: session.refreshToken,
        }).toString(),
      });
      if (res.ok) {
        const token = (await res.json()) as {
          access_token: string;
          refresh_token?: string;
          expires: number;
        };
        const refreshed: Session = {
          ...session,
          accessToken: token.access_token,
          refreshToken: token.refresh_token ?? session.refreshToken,
          expires: token.expires,
        };
        const response =
          !request.cookies.get(STORE_COOKIE)?.value &&
          pathname !== "/select-store"
            ? NextResponse.redirect(new URL("/select-store", request.url))
            : NextResponse.next();
        response.cookies.set(SESSION_COOKIE, JSON.stringify(refreshed), {
          httpOnly: true,
          sameSite: "lax",
          secure: process.env.NODE_ENV === "production",
          path: "/",
          maxAge: 60 * 60 * 24 * 7,
        });
        return response;
      }
    } catch {
      // fall through to login redirect
    }
  }

  const response = NextResponse.redirect(new URL("/login", request.url));
  response.cookies.delete(SESSION_COOKIE);
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
