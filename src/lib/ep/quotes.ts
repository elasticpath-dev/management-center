import type { PageMeta } from "../types";
import { epFetch, type EpContext } from "./client";

// The Quote API mirrors the Cart API at /v2/quotes. It is not yet part of
// @epcc-sdk/sdks-shopper, so requests go through epFetch.

export const PAGE_SIZE = 25;

export const QUOTE_STATUSES = [
  "draft",
  "pending",
  "active",
  "accepted",
  "rejected",
  "expired",
] as const;

export type QuoteSummary = {
  id: string;
  name?: string;
  description?: string;
  status?: string;
  buyerName?: string;
  buyerEmail?: string;
  total?: string;
  itemCount?: number;
  createdAt?: string;
  updatedAt?: string;
};

export type QuoteItem = {
  id: string;
  name?: string;
  sku?: string;
  quantity?: number;
  unitPrice?: string;
  total?: string;
};

type RawQuote = {
  id: string;
  name?: string;
  description?: string;
  quote_metadata?: { status?: string };
  custom_attributes?: Record<string, { value?: string }>;
  meta?: {
    display_price?: {
      with_tax?: { formatted?: string };
      without_tax?: { formatted?: string };
    };
    item_count?: number;
    timestamps?: { created_at?: string; updated_at?: string };
  };
  [key: string]: unknown;
};

function mapQuote(raw: RawQuote): QuoteSummary {
  const attributes = raw.custom_attributes;
  return {
    id: raw.id,
    name: raw.name ?? raw.id?.slice(0, 8).toUpperCase(),
    description: raw.description,
    status: raw.quote_metadata?.status,
    buyerName: attributes?.buyer_name?.value,
    buyerEmail: attributes?.buyer_email?.value,
    total:
      raw.meta?.display_price?.with_tax?.formatted ??
      raw.meta?.display_price?.without_tax?.formatted,
    itemCount: raw.meta?.item_count,
    createdAt: raw.meta?.timestamps?.created_at,
    updatedAt: raw.meta?.timestamps?.updated_at,
  };
}

export async function listQuotes(
  ctx: EpContext,
  { page = 1 }: { page?: number } = {},
): Promise<{ quotes: QuoteSummary[]; meta: PageMeta }> {
  const res = await epFetch<{
    data?: RawQuote[];
    meta?: { results?: { total?: number } };
  }>(
    `/v2/quotes?page[limit]=${PAGE_SIZE}&page[offset]=${(page - 1) * PAGE_SIZE}`,
    { ctx },
  );
  const total = res.meta?.results?.total ?? res.data?.length ?? 0;
  return {
    quotes: (res.data ?? []).map(mapQuote),
    meta: {
      currentPage: page,
      pageLimit: PAGE_SIZE,
      totalResults: total,
      totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    },
  };
}

export async function getQuote(
  ctx: EpContext,
  quoteId: string,
): Promise<QuoteSummary | null> {
  const res = await epFetch<{ data?: RawQuote }>(`/v2/quotes/${quoteId}`, {
    ctx,
  });
  return res.data ? mapQuote(res.data) : null;
}

type RawQuoteItem = {
  id: string;
  name?: string;
  sku?: string;
  quantity?: number;
  meta?: {
    display_price?: {
      with_tax?: {
        unit?: { formatted?: string };
        value?: { formatted?: string };
      };
    };
  };
};

export async function getQuoteItems(
  ctx: EpContext,
  quoteId: string,
): Promise<QuoteItem[]> {
  const res = await epFetch<{ data?: RawQuoteItem[] }>(
    `/v2/quotes/${quoteId}/items`,
    { ctx },
  );
  return (res.data ?? []).map((item) => ({
    id: item.id,
    name: item.name,
    sku: item.sku,
    quantity: item.quantity,
    unitPrice: item.meta?.display_price?.with_tax?.unit?.formatted,
    total: item.meta?.display_price?.with_tax?.value?.formatted,
  }));
}

export async function updateQuoteStatus(
  ctx: EpContext,
  quoteId: string,
  status: string,
): Promise<void> {
  await epFetch(`/v2/quotes/${quoteId}`, {
    ctx,
    method: "PUT",
    body: {
      data: {
        type: "quote",
        quote_metadata: { status },
      },
    },
  });
}
