import { createClient, type Client } from "@epcc-sdk/sdks-shopper";
import { epBaseUrl } from "../env";
import type { Session, StoreSelection } from "../types";

export type EpContext = {
  session: Session;
  store: StoreSelection;
  // Account management authentication token for impersonated calls.
  accountToken?: string;
};

export function contextHeaders(ctx: EpContext): Record<string, string> {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${ctx.session.accessToken}`,
    "EP-STORE-ID": ctx.store.storeId,
  };
  if (ctx.store.orgId) {
    headers["EP-ORG-ID"] = ctx.store.orgId;
  }
  if (ctx.accountToken) {
    headers["EP-Account-Management-Authentication-Token"] = ctx.accountToken;
  }
  return headers;
}

// A fresh @epcc-sdk/sdks-shopper client scoped to the current business user,
// org/store selection and (optionally) an impersonated account. Created per
// request — no shared mutable client state across users.
export function epClient(ctx: EpContext): Client {
  return createClient({
    baseUrl: epBaseUrl(),
    headers: contextHeaders(ctx),
  });
}

export class EpApiError extends Error {
  status: number;
  detail?: string;

  constructor(status: number, message: string, detail?: string) {
    super(message);
    this.status = status;
    this.detail = detail;
  }
}

// Raw fetch for the handful of endpoints not covered by the shopper SDK
// (business-user profile, authentication realms, quotes, ...).
export async function epFetch<T = unknown>(
  path: string,
  options: {
    ctx?: EpContext;
    token?: string;
    method?: string;
    body?: unknown;
    headers?: Record<string, string>;
  } = {},
): Promise<T> {
  const { ctx, token, method = "GET", body, headers = {} } = options;
  const baseHeaders: Record<string, string> = ctx
    ? contextHeaders(ctx)
    : token
      ? { Authorization: `Bearer ${token}` }
      : {};

  const res = await fetch(`${epBaseUrl()}${path}`, {
    method,
    headers: {
      ...baseHeaders,
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });

  if (!res.ok) {
    let detail: string | undefined;
    try {
      const payload = await res.json();
      detail =
        payload?.errors?.[0]?.detail ??
        payload?.errors?.[0]?.title ??
        JSON.stringify(payload);
    } catch {
      // non-JSON error body
    }
    throw new EpApiError(
      res.status,
      `Elastic Path request failed: ${method} ${path} → ${res.status}`,
      detail,
    );
  }

  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}
