import { cookies } from "next/headers";
import type { ImpersonationSession, Session, StoreSelection } from "./types";
import {
  IMPERSONATION_COOKIE,
  SESSION_COOKIE,
  STORE_COOKIE,
} from "./cookies";

const BASE_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

function parse<T>(raw: string | undefined): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export async function getSession(): Promise<Session | null> {
  const jar = await cookies();
  return parse<Session>(jar.get(SESSION_COOKIE)?.value);
}

export async function setSession(session: Session): Promise<void> {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, JSON.stringify(session), {
    ...BASE_COOKIE_OPTIONS,
    // Keep the cookie alive past access-token expiry so the refresh token
    // can be used; 7 days is a sensible working-session horizon.
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function getStoreSelection(): Promise<StoreSelection | null> {
  const jar = await cookies();
  return parse<StoreSelection>(jar.get(STORE_COOKIE)?.value);
}

export async function setStoreSelection(selection: StoreSelection): Promise<void> {
  const jar = await cookies();
  jar.set(STORE_COOKIE, JSON.stringify(selection), {
    ...BASE_COOKIE_OPTIONS,
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function getImpersonation(): Promise<ImpersonationSession | null> {
  const jar = await cookies();
  const session = parse<ImpersonationSession>(
    jar.get(IMPERSONATION_COOKIE)?.value,
  );
  if (!session) return null;
  const selected = session.accounts[session.selected];
  if (!selected || new Date(selected.expires).getTime() <= Date.now()) {
    return null;
  }
  return session;
}

export async function setImpersonation(
  session: ImpersonationSession,
): Promise<void> {
  const jar = await cookies();
  jar.set(IMPERSONATION_COOKIE, JSON.stringify(session), {
    ...BASE_COOKIE_OPTIONS,
    maxAge: 60 * 60 * 24,
  });
}

export async function clearImpersonation(): Promise<void> {
  const jar = await cookies();
  jar.delete(IMPERSONATION_COOKIE);
}

export async function clearAllSessionCookies(): Promise<void> {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
  jar.delete(STORE_COOKIE);
  jar.delete(IMPERSONATION_COOKIE);
}

// For pages/actions that must have an authenticated business user + store.
export async function requireContext(): Promise<{
  session: Session;
  store: StoreSelection;
}> {
  const session = await getSession();
  const store = await getStoreSelection();
  if (!session || !store) {
    throw new Error("Not authenticated");
  }
  return { session, store };
}
