import {
  getAnOrder,
  getCustomerOrders,
  getOrderItems,
  updateAnOrder,
} from "@epcc-sdk/sdks-shopper";
import type { PageMeta } from "../types";
import { epClient, type EpContext } from "./client";

export const PAGE_SIZE = 25;

export type OrderFilters = {
  status?: string;
  payment?: string;
  shipping?: string;
  email?: string;
  accountId?: string;
  page?: number;
};

export type OrderSummary = {
  id: string;
  status?: string;
  payment?: string;
  shipping?: string;
  customerName?: string;
  customerEmail?: string;
  total?: string;
  createdAt?: string;
};

type RawOrder = {
  id: string;
  status?: string;
  payment?: string;
  shipping?: string;
  customer?: { name?: string; email?: string };
  contact?: { name?: string; email?: string };
  meta?: {
    display_price?: { with_tax?: { formatted?: string } };
    timestamps?: { created_at?: string };
  };
  relationships?: { items?: { data?: Array<{ id: string }> } };
  [key: string]: unknown;
};

function toSummary(order: RawOrder): OrderSummary {
  return {
    id: order.id,
    status: order.status,
    payment: order.payment,
    shipping: order.shipping,
    customerName: order.customer?.name ?? order.contact?.name,
    customerEmail: order.customer?.email ?? order.contact?.email,
    total: order.meta?.display_price?.with_tax?.formatted,
    createdAt: order.meta?.timestamps?.created_at,
  };
}

function buildFilter(filters: OrderFilters): string | undefined {
  const parts: string[] = [];
  if (filters.status) parts.push(`eq(status,${filters.status})`);
  if (filters.payment) parts.push(`eq(payment,${filters.payment})`);
  if (filters.shipping) parts.push(`eq(shipping,${filters.shipping})`);
  if (filters.email) parts.push(`like(customer.email,*${filters.email}*)`);
  if (filters.accountId) parts.push(`eq(account_id,${filters.accountId})`);
  return parts.length > 0 ? parts.join(":") : undefined;
}

export async function listOrders(
  ctx: EpContext,
  filters: OrderFilters = {},
): Promise<{ orders: OrderSummary[]; meta: PageMeta }> {
  const page = filters.page ?? 1;
  const filter = buildFilter(filters);
  const res = await getCustomerOrders({
    client: epClient(ctx),
    query: {
      ...(filter ? { filter } : {}),
      "page[limit]": PAGE_SIZE,
      "page[offset]": (page - 1) * PAGE_SIZE,
    },
    throwOnError: true,
  });
  const body = res.data as {
    data?: RawOrder[];
    meta?: { results?: { total?: number } };
  };
  const total = body?.meta?.results?.total ?? 0;
  return {
    orders: (body?.data ?? []).map(toSummary),
    meta: {
      currentPage: page,
      pageLimit: PAGE_SIZE,
      totalResults: total,
      totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    },
  };
}

export type OrderItem = {
  id: string;
  name?: string;
  sku?: string;
  quantity?: number;
  unitPrice?: string;
  total?: string;
  imageHref?: string;
};

export type OrderDetail = OrderSummary & {
  items: OrderItem[];
  billingAddress?: Record<string, unknown>;
  shippingAddress?: Record<string, unknown>;
  withoutTax?: string;
  raw: RawOrder;
};

type RawItem = {
  id: string;
  name?: string;
  sku?: string;
  quantity?: number;
  unit_price?: { amount?: number };
  image?: { href?: string };
  meta?: {
    display_price?: {
      with_tax?: {
        unit?: { formatted?: string };
        value?: { formatted?: string };
      };
    };
  };
};

export async function getOrder(
  ctx: EpContext,
  orderId: string,
): Promise<OrderDetail | null> {
  const client = epClient(ctx);
  const [orderRes, itemsRes] = await Promise.all([
    getAnOrder({ client, path: { orderID: orderId } }),
    getOrderItems({ client, path: { orderID: orderId } }),
  ]);
  const order = (orderRes.data as { data?: RawOrder })?.data;
  if (!order) return null;

  const rawItems = ((itemsRes.data as { data?: RawItem[] })?.data ?? []).filter(
    // Promotion/custom-discount lines have no SKU; keep product lines and
    // shipping lines visible.
    (item) => item.unit_price !== undefined,
  );

  return {
    ...toSummary(order),
    withoutTax: (
      order.meta?.display_price as { without_tax?: { formatted?: string } }
    )?.without_tax?.formatted,
    billingAddress: order["billing_address"] as Record<string, unknown>,
    shippingAddress: order["shipping_address"] as Record<string, unknown>,
    items: rawItems.map((item) => ({
      id: item.id,
      name: item.name,
      sku: item.sku,
      quantity: item.quantity,
      unitPrice: item.meta?.display_price?.with_tax?.unit?.formatted,
      total: item.meta?.display_price?.with_tax?.value?.formatted,
      imageHref: item.image?.href,
    })),
    raw: order,
  };
}

export async function cancelOrder(ctx: EpContext, orderId: string) {
  await updateAnOrder({
    client: epClient(ctx),
    path: { orderID: orderId },
    body: { data: { type: "order", status: "cancelled" } } as never,
    throwOnError: true,
  });
}

export async function fulfillOrder(ctx: EpContext, orderId: string) {
  await updateAnOrder({
    client: epClient(ctx),
    path: { orderID: orderId },
    body: { data: { type: "order", shipping: "fulfilled" } } as never,
    throwOnError: true,
  });
}
