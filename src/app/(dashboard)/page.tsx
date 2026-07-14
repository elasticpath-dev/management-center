import Link from "next/link";
import { listAccounts, listAccountMembers } from "@/lib/ep/accounts";
import { listOrders } from "@/lib/ep/orders";
import { listQuotes } from "@/lib/ep/quotes";
import { requireContext } from "@/lib/session";
import {
  Card,
  CardHeader,
  EmptyState,
  StatusBadge,
  Table,
} from "@/components/ui";

export const metadata = { title: "Dashboard" };

async function safe<T>(promise: Promise<T>): Promise<T | null> {
  try {
    return await promise;
  } catch {
    return null;
  }
}

export default async function DashboardPage() {
  const { session, store } = await requireContext();
  const ctx = { session, store };

  const [orders, quotes, accounts, members] = await Promise.all([
    safe(listOrders(ctx, {})),
    safe(listQuotes(ctx)),
    safe(listAccounts(ctx, {})),
    safe(listAccountMembers(ctx, {})),
  ]);

  const stats = [
    {
      label: "Orders",
      value: orders?.meta.totalResults,
      href: "/orders",
    },
    {
      label: "Quotes",
      value: quotes?.meta.totalResults,
      href: "/quotes",
    },
    {
      label: "Accounts",
      value: accounts?.meta.totalResults,
      href: "/accounts",
    },
    {
      label: "Members",
      value: members?.meta.totalResults,
      href: "/members",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-ink-950">
          Welcome back, {session.user.name.split(" ")[0]}
        </h1>
        <p className="mt-1 text-sm text-ink-500">
          Here is what is happening in {store.storeName}.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((stat) => (
          <Link key={stat.label} href={stat.href}>
            <Card className="px-5 py-4 transition-shadow hover:shadow-md">
              <p className="text-xs font-medium uppercase tracking-wide text-ink-500">
                {stat.label}
              </p>
              <p className="mt-1 text-2xl font-semibold text-ink-950">
                {stat.value ?? "—"}
              </p>
            </Card>
          </Link>
        ))}
      </div>

      <Card>
        <CardHeader
          title="Recent orders"
          description="The five most recent orders in this store."
        />
        {orders && orders.orders.length > 0 ? (
          <Table headers={["Order", "Customer", "Status", "Payment", "Total"]}>
            {orders.orders.slice(0, 5).map((order) => (
              <tr key={order.id} className="hover:bg-ink-50">
                <td className="px-5 py-3">
                  <Link
                    href={`/orders/${order.id}`}
                    className="font-medium text-brand-700 hover:text-brand-800"
                  >
                    {order.id.slice(0, 8).toUpperCase()}
                  </Link>
                  <p className="text-xs text-ink-400">
                    {order.createdAt
                      ? new Date(order.createdAt).toLocaleString()
                      : ""}
                  </p>
                </td>
                <td className="px-5 py-3">
                  <p className="text-ink-900">{order.customerName ?? "—"}</p>
                  <p className="text-xs text-ink-500">{order.customerEmail}</p>
                </td>
                <td className="px-5 py-3">
                  <StatusBadge status={order.status} />
                </td>
                <td className="px-5 py-3">
                  <StatusBadge status={order.payment} />
                </td>
                <td className="px-5 py-3 font-medium">{order.total ?? "—"}</td>
              </tr>
            ))}
          </Table>
        ) : (
          <EmptyState
            title={orders ? "No orders yet" : "Orders could not be loaded"}
            description={
              orders
                ? "Orders placed in this store will appear here."
                : "Check that your user has permission to read orders in this store."
            }
          />
        )}
      </Card>
    </div>
  );
}
