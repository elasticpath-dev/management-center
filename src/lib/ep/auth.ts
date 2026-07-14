import { epBaseUrl } from "../env";
import type { EpStore, Session } from "../types";
import { epFetch } from "./client";

type TokenResponse = {
  access_token: string;
  refresh_token?: string;
  expires: number;
  expires_in: number;
  token_type: string;
};

async function requestToken(
  params: Record<string, string>,
): Promise<TokenResponse> {
  const res = await fetch(`${epBaseUrl()}/oauth/access_token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(params).toString(),
    cache: "no-store",
  });
  if (!res.ok) {
    const status = res.status;
    let detail = "";
    try {
      const payload = await res.json();
      detail = payload?.errors?.[0]?.detail ?? payload?.error ?? "";
    } catch {
      // ignore
    }
    if (status === 401 || status === 403) {
      throw new Error("Invalid email or password.");
    }
    throw new Error(detail || `Authentication failed (${status}).`);
  }
  return (await res.json()) as TokenResponse;
}

// Business-user login: the same credentials used for Commerce Manager.
export async function passwordLogin(
  username: string,
  password: string,
): Promise<TokenResponse> {
  return requestToken({ grant_type: "password", username, password });
}

export async function refreshAccessToken(
  refreshToken: string,
): Promise<TokenResponse> {
  return requestToken({ grant_type: "refresh_token", refresh_token: refreshToken });
}

type EpUserResponse = {
  data: { id: string; name: string; email: string };
};

export async function fetchUserProfile(
  token: string,
): Promise<Session["user"]> {
  const res = await epFetch<EpUserResponse>("/v2/user", { token });
  return {
    id: res.data.id,
    name: res.data.name,
    email: res.data.email,
  };
}

export type EpOrganization = {
  id: string;
  name: string;
  description?: string;
};

export async function fetchUserOrganizations(
  token: string,
): Promise<EpOrganization[]> {
  const res = await epFetch<{
    data?: Array<{ id: string; name: string; description?: string }>;
  }>("/v2/user/organizations?page[limit]=100", { token });
  return (res.data ?? []).map((org) => ({
    id: org.id,
    name: org.name,
    description: org.description,
  }));
}

// Stores that belong to an organization, resolved with the EP-ORG-ID header.
export async function fetchOrganizationStores(
  token: string,
  orgId: string,
): Promise<EpStore[]> {
  const res = await epFetch<{
    data?: Array<{ id: string; name: string }>;
  }>("/v2/stores?page[limit]=100", {
    token,
    headers: { "EP-ORG-ID": orgId },
  });
  return (res.data ?? []).map((store) => ({
    id: store.id,
    name: store.name,
    organizationId: orgId,
  }));
}

type EpUserStoresResponse = {
  data: Array<{
    id: string;
    name: string;
    relationships?: {
      organization?: { data?: { id?: string } };
    };
    organization_id?: string;
  }>;
  included?: {
    organizations?: Array<{ id: string; name: string }>;
  };
  meta?: { results?: { total?: number } };
};

export async function fetchUserStores(token: string): Promise<EpStore[]> {
  const res = await epFetch<EpUserStoresResponse>(
    "/v2/user/stores?page[limit]=100&page[offset]=0",
    { token },
  );
  const orgNames = new Map(
    (res.included?.organizations ?? []).map((o) => [o.id, o.name]),
  );
  return (res.data ?? []).map((store) => {
    const orgId =
      store.organization_id ??
      store.relationships?.organization?.data?.id ??
      undefined;
    return {
      id: store.id,
      name: store.name,
      organizationId: orgId,
      organizationName: orgId ? orgNames.get(orgId) : undefined,
    };
  });
}
