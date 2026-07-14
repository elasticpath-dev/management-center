import Link from "next/link";
import { notFound } from "next/navigation";
import { getOrder } from "@/lib/ep/orders";
import { requireContext } from "@/lib/session";
import {
  Card,
  CardHeader,
  DescriptionList,
  EmptyState,
  StatusBadge,
  Table,
} from "@/components/ui";
import { OrderActions } from "./OrderActions";

export const metadata = { title: "Order detail" };

function formatAddress(address?: Record<string, unknown>): string {
  if (!address) return "—";
  const parts = [
    [address.first_name, address.last_name].filter(Boolean).join(" "),
    address.line_1,
    address.line_2,
    [address.city, address.postcode].filter(Boolean).join(" "),
    address.county,
    address.country,
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(", ") : "—";
}

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const { orderId } = await params;
  const { session, store } = await requireContext();
  const order = await getOrder({ session, store }, orderId);
  if (!order) notFound();

  const cancellable =
    order.status !== "cancelled" && order.payment !== "paid";
  const fulfillable =
    order.status !== "cancelled" && order.shipping !== "fulfilled";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            href="/orders"
            className="text-xs font-medium text-ink-500 hover:text-ink-700"
          >
            ← Back to orders
          </Link>
          <h1 className="mt-1 text-xl font-semibold text-ink-950">
            Order {order.id.slice(0, 8).toUpperCase()}
          </h1>
          <div className="mt-2 flex items-center gap-2">
            <StatusBadge status={order.status} />
            <StatusBadge status={order.payment} />
            <StatusBadge status={order.shipping} />
          </div>
        </div>
        <OrderActions
          orderId={order.id}
          cancellable={cancellable}
          fulfillable={fulfillable}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Items" />
          {order.items.length > 0 ? (
            <Table headers={["Product", "SKU", "Qty", "Unit price", "Total"]}>
              {order.items.map((item) => (
                <tr key={item.id}>
                  <td className="px-5 py-3 font-medium text-ink-900">
                    {item.name ?? "—"}
                  </td>
                  <td className="px-5 py-3 text-ink-500">{item.sku ?? "—"}</td>
                  <td className="px-5 py-3">{item.quantity}</td>
                  <td className="px-5 py-3">{item.unitPrice ?? "—"}</td>
                  <td className="px-5 py-3 font-medium">{item.total ?? "—"}</td>
                </tr>
              ))}
            </Table>
          ) : (
            <EmptyState title="No items on this order" />
          )}
          <div className="flex justify-end gap-8 border-t border-ink-100 px-5 py-4 text-sm">
            <div className="text-right">
              <p className="text-ink-500">Subtotal (excl. tax)</p>
              <p className="mt-0.5 font-medium text-ink-900">
                {order.withoutTax ?? "—"}
              </p>
            </div>
            <div className="text-right">
              <p className="text-ink-500">Total</p>
              <p className="mt-0.5 text-base font-semibold text-ink-950">
                {order.total ?? "—"}
              </p>
            </div>
          </div>
        </Card>

        <div className="space-y-6">
          <Card className="px-5 py-4">
            <h2 className="mb-4 text-sm font-semibold text-ink-900">
              Customer
            </h2>
            <DescriptionList
              items={[
                { label: "Name", value: order.customerName ?? "—" },
                { label: "Email", value: order.customerEmail ?? "—" },
                {
                  label: "Placed",
                  value: order.createdAt
                    ? new Date(order.createdAt).toLocaleString()
                    : "—",
                },
                { label: "Order ID", value: order.id },
              ]}
            />
          </Card>
          <Card className="px-5 py-4">
            <h2 className="mb-4 text-sm font-semibold text-ink-900">
              Addresses
            </h2>
            <DescriptionList
              items={[
                {
                  label: "Shipping",
                  value: formatAddress(order.shippingAddress),
                },
                {
                  label: "Billing",
                  value: formatAddress(order.billingAddress),
                },
              ]}
            />
          </Card>
        </div>
      </div>
    </div>
  );
}
