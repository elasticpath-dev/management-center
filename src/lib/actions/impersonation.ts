"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import {
  impersonateMember,
  listPasswordProfiles,
  type PasswordProfile,
} from "../ep/impersonation";
import {
  clearImpersonation,
  getImpersonation,
  requireContext,
  setImpersonation,
} from "../session";
import type { ActionResult } from "../types";

export async function listPasswordProfilesAction(): Promise<
  ActionResult<PasswordProfile[]>
> {
  try {
    const ctx = await requireContext();
    const profiles = await listPasswordProfiles({
      session: ctx.session,
      store: ctx.store,
    });
    return { ok: true, data: profiles };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : "Could not load password profiles.",
    };
  }
}

export async function startImpersonationAction(
  memberId: string,
  passwordProfileId?: string,
): Promise<ActionResult> {
  try {
    const ctx = await requireContext();
    const session = await impersonateMember(
      { session: ctx.session, store: ctx.store },
      memberId,
      passwordProfileId,
    );
    await setImpersonation(session);
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error ? error.message : "Impersonation failed.",
    };
  }
  redirect("/impersonate");
}

export async function switchImpersonatedAccountAction(
  accountId: string,
): Promise<ActionResult> {
  const impersonation = await getImpersonation();
  if (!impersonation) {
    return { ok: false, error: "No active impersonation session." };
  }
  if (!impersonation.accounts[accountId]) {
    return { ok: false, error: "The member does not belong to that account." };
  }
  await setImpersonation({ ...impersonation, selected: accountId });
  revalidatePath("/impersonate");
  return { ok: true };
}

export async function endImpersonationAction(): Promise<void> {
  await clearImpersonation();
  redirect("/members");
}
