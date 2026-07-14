"use server";

import { redirect } from "next/navigation";
import {
  fetchOrganizationStores,
  fetchUserOrganizations,
  fetchUserProfile,
  fetchUserStores,
  passwordLogin,
} from "../ep/auth";
import {
  clearAllSessionCookies,
  getSession,
  setSession,
  setStoreSelection,
} from "../session";
import type { ActionResult } from "../types";

export async function loginAction(
  _prev: unknown,
  formData: FormData,
): Promise<ActionResult> {
  const username = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!username || !password) {
    return { ok: false, error: "Email and password are required." };
  }

  let hasOrganizations = false;
  let standaloneStores: Awaited<ReturnType<typeof fetchUserStores>> = [];
  try {
    const token = await passwordLogin(username, password);
    const user = await fetchUserProfile(token.access_token);
    await setSession({
      accessToken: token.access_token,
      refreshToken: token.refresh_token,
      expires: token.expires,
      user,
    });
    const [organizations, stores] = await Promise.all([
      fetchUserOrganizations(token.access_token).catch(() => []),
      fetchUserStores(token.access_token).catch(() => []),
    ]);
    hasOrganizations = organizations.length > 0;
    standaloneStores = stores.filter((store) => !store.organizationId);
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Login failed.",
    };
  }

  // Only auto-select when there is exactly one possible scope.
  if (!hasOrganizations && standaloneStores.length === 1) {
    await setStoreSelection({
      storeId: standaloneStores[0].id,
      storeName: standaloneStores[0].name,
    });
    redirect("/");
  }
  redirect("/select-store");
}

export async function selectStoreAction(formData: FormData): Promise<void> {
  const session = await getSession();
  if (!session) redirect("/login");

  const storeId = String(formData.get("storeId") ?? "");
  const orgId = String(formData.get("orgId") ?? "") || undefined;

  if (orgId) {
    const [organizations, stores] = await Promise.all([
      fetchUserOrganizations(session.accessToken),
      fetchOrganizationStores(session.accessToken, orgId),
    ]);
    const organization = organizations.find((org) => org.id === orgId);
    const store = stores.find((s) => s.id === storeId);
    if (!organization || !store) {
      throw new Error("Selected store is not available to this user.");
    }
    await setStoreSelection({
      storeId: store.id,
      storeName: store.name,
      orgId: organization.id,
      orgName: organization.name,
    });
  } else {
    const stores = await fetchUserStores(session.accessToken);
    const store = stores.find(
      (s) => s.id === storeId && !s.organizationId,
    );
    if (!store) {
      throw new Error("Selected store is not available to this user.");
    }
    await setStoreSelection({ storeId: store.id, storeName: store.name });
  }
  redirect("/");
}

export async function logoutAction(): Promise<void> {
  await clearAllSessionCookies();
  redirect("/login");
}
