import { randomBytes } from "node:crypto";
import { postV2AccountMembersTokens } from "@epcc-sdk/sdks-shopper";
import { epDefaultPasswordProfileId } from "../env";
import type { ImpersonatedAccount, ImpersonationSession } from "../types";
import { epClient, epFetch, type EpContext } from "./client";

// Impersonation mints an account management authentication token for an
// account member. Elastic Path has no direct "token for member X" endpoint,
// so the flow is:
//   1. find the member's user-authentication-info record in the Account
//      Management realm
//   2. attach a temporary password-profile credential with a random password
//   3. authenticate with it via POST /v2/account-members/tokens
//   4. delete the temporary credential
// The temporary password is random per impersonation and never leaves the
// server.

async function getAccountManagementRealmId(ctx: EpContext): Promise<string> {
  const res = await epFetch<{
    data?: {
      relationships?: { authentication_realm?: { data?: { id?: string } } };
    };
  }>("/v2/settings/account-authentication", { ctx });
  const realmId = res.data?.relationships?.authentication_realm?.data?.id;
  if (!realmId) {
    throw new Error("Could not resolve the Account Management authentication realm.");
  }
  return realmId;
}

export type PasswordProfile = {
  id: string;
  name?: string;
  username_format?: string;
};

// All password profiles in the store's Account Management realm; the user
// picks one before impersonation starts.
export async function listPasswordProfiles(
  ctx: EpContext,
): Promise<PasswordProfile[]> {
  const realmId = await getAccountManagementRealmId(ctx);
  const res = await epFetch<{
    data?: Array<{ id: string; name?: string; username_format?: string }>;
  }>(`/v2/authentication-realms/${realmId}/password-profiles?page[limit]=100`, {
    ctx,
  });
  return (res.data ?? []).map((profile) => ({
    id: profile.id,
    name: profile.name,
    username_format: profile.username_format,
  }));
}

async function getPasswordProfileId(
  ctx: EpContext,
  realmId: string,
): Promise<string> {
  const configured = epDefaultPasswordProfileId();
  if (configured) return configured;
  const res = await epFetch<{ data?: Array<{ id: string }> }>(
    `/v2/authentication-realms/${realmId}/password-profiles`,
    { ctx },
  );
  const profileId = res.data?.[0]?.id;
  if (!profileId) {
    throw new Error(
      "No password profile exists in the Account Management realm; one is required for impersonation.",
    );
  }
  return profileId;
}

type UserAuthInfo = { id: string; email?: string; name?: string };

async function findUserAuthenticationInfo(
  ctx: EpContext,
  realmId: string,
  accountMemberId: string,
): Promise<UserAuthInfo> {
  // The user-authentication-info record shares its id with the account member.
  const res = await epFetch<{ data?: UserAuthInfo[] }>(
    `/v2/authentication-realms/${realmId}/user-authentication-info?filter=eq(id,${accountMemberId})`,
    { ctx },
  );
  const info = res.data?.[0];
  if (!info?.email) {
    throw new Error(
      "This account member has no user authentication record in the Account Management realm.",
    );
  }
  return info;
}

export async function impersonateMember(
  ctx: EpContext,
  accountMemberId: string,
  passwordProfileId?: string,
): Promise<ImpersonationSession> {
  const realmId = await getAccountManagementRealmId(ctx);
  const [profileId, authInfo] = await Promise.all([
    passwordProfileId
      ? Promise.resolve(passwordProfileId)
      : getPasswordProfileId(ctx, realmId),
    findUserAuthenticationInfo(ctx, realmId, accountMemberId),
  ]);

  const temporaryPassword = `Mc!${randomBytes(24).toString("base64url")}`;
  const credential = await epFetch<{ data?: { id?: string } }>(
    `/v2/authentication-realms/${realmId}/user-authentication-info/${authInfo.id}/user-authentication-password-profile-info`,
    {
      ctx,
      method: "POST",
      body: {
        data: {
          type: "user_authentication_password_profile_info",
          password_profile_id: profileId,
          username: authInfo.email!.toLowerCase(),
          password: temporaryPassword,
        },
      },
    },
  );
  const credentialId = credential.data?.id;

  try {
    const tokenRes = await postV2AccountMembersTokens({
      client: epClient(ctx),
      body: {
        data: {
          type: "account_management_authentication_token",
          authentication_mechanism: "password",
          password_profile_id: profileId,
          username: authInfo.email!.toLowerCase(),
          password: temporaryPassword,
        },
      } as never,
      throwOnError: true,
    });

    const body = tokenRes.data as {
      data?: Array<{
        account_id: string;
        account_name: string;
        expires: string;
        token: string;
        type: string;
      }>;
    };
    const tokens = body?.data ?? [];
    if (tokens.length === 0) {
      throw new Error("The member does not belong to any account, so no token could be minted.");
    }

    const accounts: Record<string, ImpersonatedAccount> = {};
    for (const token of tokens) {
      accounts[token.account_id] = {
        account_id: token.account_id,
        account_name: token.account_name,
        expires: token.expires,
        token: token.token,
        type: "account_management_authentication_token",
      };
    }

    return {
      accounts,
      selected: tokens[0].account_id,
      accountMemberId,
      memberName: authInfo.name ?? "",
      memberEmail: authInfo.email ?? "",
    };
  } finally {
    if (credentialId) {
      // Always remove the temporary credential, even when minting fails.
      await epFetch(
        `/v2/authentication-realms/${realmId}/user-authentication-info/${authInfo.id}/user-authentication-password-profile-info/${credentialId}`,
        { ctx, method: "DELETE" },
      ).catch(() => {
        // Best-effort cleanup; an orphaned credential only contains a random
        // password nobody knows.
      });
    }
  }
}
