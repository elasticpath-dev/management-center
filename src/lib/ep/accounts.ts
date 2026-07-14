import {
  getV2AccountMembers,
  getV2AccountMembersAccountMemberId,
  getV2Accounts,
  getV2AccountsAccountId,
  getV2AccountsAccountIdAccountMemberships,
} from "@epcc-sdk/sdks-shopper";
import type {
  AccountMemberSummary,
  AccountSummary,
  PageMeta,
} from "../types";
import { epClient, epFetch, type EpContext } from "./client";

export const PAGE_SIZE = 25;

function pageMeta(meta: unknown, page: number): PageMeta {
  const results = (meta as { results?: { total?: number } })?.results;
  const total = results?.total ?? 0;
  return {
    currentPage: page,
    pageLimit: PAGE_SIZE,
    totalResults: total,
    totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  };
}

export async function listAccounts(
  ctx: EpContext,
  { search, page = 1 }: { search?: string; page?: number },
): Promise<{ accounts: AccountSummary[]; meta: PageMeta }> {
  const res = await getV2Accounts({
    client: epClient(ctx),
    query: {
      ...(search ? { filter: `like(name,*${search}*)` } : {}),
      "page[limit]": BigInt(PAGE_SIZE),
      "page[offset]": BigInt((page - 1) * PAGE_SIZE),
    },
    throwOnError: true,
  });
  const body = res.data as {
    data?: AccountSummary[];
    meta?: unknown;
  };
  return {
    accounts: (body?.data ?? []).map((a) => ({
      id: a.id,
      name: a.name,
      legal_name: a.legal_name,
      registration_id: a.registration_id,
      external_ref: a.external_ref,
      created_at: (a as { meta?: { timestamps?: { created_at?: string } } })
        .meta?.timestamps?.created_at,
    })),
    meta: pageMeta(body?.meta, page),
  };
}

export async function getAccount(
  ctx: EpContext,
  accountId: string,
): Promise<AccountSummary | null> {
  const res = await getV2AccountsAccountId({
    client: epClient(ctx),
    path: { accountID: accountId },
  });
  const account = (res.data as { data?: AccountSummary })?.data;
  if (!account) return null;
  return {
    id: account.id,
    name: account.name,
    legal_name: account.legal_name,
    registration_id: account.registration_id,
    external_ref: account.external_ref,
    created_at: (
      account as { meta?: { timestamps?: { created_at?: string } } }
    ).meta?.timestamps?.created_at,
  };
}

// Members belonging to one account (via its account memberships).
export async function listAccountMembersOfAccount(
  ctx: EpContext,
  accountId: string,
): Promise<AccountMemberSummary[]> {
  const res = await getV2AccountsAccountIdAccountMemberships({
    client: epClient(ctx),
    path: { accountID: accountId },
    query: { include: "account_member" as never },
  });
  const body = res.data as {
    included?: { account_members?: AccountMemberSummary[] };
  };
  return (body?.included?.account_members ?? []).map((m) => ({
    id: m.id,
    name: m.name,
    email: m.email,
  }));
}

export async function listAccountMembers(
  ctx: EpContext,
  { search, page = 1 }: { search?: string; page?: number },
): Promise<{ members: AccountMemberSummary[]; meta: PageMeta }> {
  const res = await getV2AccountMembers({
    client: epClient(ctx),
    query: {
      ...(search ? { filter: `like(email,*${search}*)` } : {}),
      "page[limit]": BigInt(PAGE_SIZE),
      "page[offset]": BigInt((page - 1) * PAGE_SIZE),
    } as never,
    throwOnError: true,
  });
  const body = res.data as {
    data?: AccountMemberSummary[];
    meta?: unknown;
  };
  return {
    members: (body?.data ?? []).map((m) => ({
      id: m.id,
      name: m.name,
      email: m.email,
      created_at: (m as { meta?: { timestamps?: { created_at?: string } } })
        .meta?.timestamps?.created_at,
    })),
    meta: pageMeta(body?.meta, page),
  };
}

export async function getAccountMember(
  ctx: EpContext,
  memberId: string,
): Promise<AccountMemberSummary | null> {
  const res = await getV2AccountMembersAccountMemberId({
    client: epClient(ctx),
    path: { accountMemberID: memberId },
  });
  const member = (res.data as { data?: AccountMemberSummary })?.data;
  if (!member) return null;
  return { id: member.id, name: member.name, email: member.email };
}

export type MemberMembership = {
  accountId: string;
  accountName?: string;
  legalName?: string;
};

// The member → accounts direction has no SDK helper; hit the endpoint directly.
export async function listMemberships(
  ctx: EpContext,
  memberId: string,
): Promise<MemberMembership[]> {
  const res = await epFetch<{
    data?: Array<{ relationships?: { account?: { data?: { id?: string } } } }>;
    included?: { accounts?: Array<{ id: string; name?: string; legal_name?: string }> };
  }>(`/v2/account-members/${memberId}/account-memberships?include=account`, {
    ctx,
  });
  const accounts = res.included?.accounts ?? [];
  if (accounts.length > 0) {
    return accounts.map((a) => ({
      accountId: a.id,
      accountName: a.name,
      legalName: a.legal_name,
    }));
  }
  return (res.data ?? [])
    .map((m) => m.relationships?.account?.data?.id)
    .filter((id): id is string => Boolean(id))
    .map((id) => ({ accountId: id }));
}
