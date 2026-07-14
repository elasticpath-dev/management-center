"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { OrderSummary } from "@/lib/ep/orders";
import { memberOrdersAction } from "@/lib/actions/shop";
import { Card, Spinner, StatusBadge, Table } from "@/components/ui";

export function OrdersTab() {
  const [orders, setOrders] = useState<OrderSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    memberOrdersAction().then((result) => {
      if (result.ok) {
        setOrders(result.data ?? []);
      } else {
        setError(result.error);
        setOrders([]);
      }
    });
  }, []);

  return (
    <Card>
      <div className="border-b border-ink-100 px-5 py-4">
        <h2 className="text-sm font-semibold text-ink-900">
          Orders for this account
        </h2>
      </div>
      {orders === null ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : error ? (
        <p className="px-5 py-10 text-center text-sm text-red-600">{error}</p>
      ) : orders.length === 0 ? (
        <p className="px-5 py-10 text-center text-sm text-ink-500">
          No orders have been placed for this account yet.
        </p>
      ) : (
        <Table headers={["Order", "Status", "Payment", "Total", "Placed"]}>
          {orders.map((order) => (
            <tr key={order.id} className="hover:bg-ink-50">
              <td className="px-5 py-3">
                <Link
                  href={`/orders/${order.id}`}
                  className="font-medium text-brand-700 hover:text-brand-800"
                >
                  {order.id.slice(0, 8).toUpperCase()}
                </Link>
              </td>
              <td className="px-5 py-3">
                <StatusBadge status={order.status} />
              </td>
              <td className="px-5 py-3">
                <StatusBadge status={order.payment} />
              </td>
              <td className="px-5 py-3 font-medium">{order.total ?? "—"}</td>
              <td className="px-5 py-3 text-ink-500">
                {order.createdAt
                  ? new Date(order.createdAt).toLocaleString()
                  : "—"}
              </td>
            </tr>
          ))}
        </Table>
      )}
    </Card>
  );
}
