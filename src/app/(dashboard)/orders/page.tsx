import Link from "next/link";
import { listOrders } from "@/lib/ep/orders";
import { requireContext } from "@/lib/session";
import { Pagination } from "@/components/Pagination";
import {
  Button,
  Card,
  EmptyState,
  Input,
  PageHeader,
  Select,
  StatusBadge,
  Table,
} from "@/components/ui";

export const metadata = { title: "Orders" };

const STATUS_OPTIONS = ["", "incomplete", "complete", "processing", "cancelled"];
const PAYMENT_OPTIONS = ["", "unpaid", "authorized", "paid", "refunded"];
const SHIPPING_OPTIONS = ["", "unfulfilled", "fulfilled"];

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const params = await searchParams;
  const { session, store } = await requireContext();
  const filters = {
    status: params.status || undefined,
    payment: params.payment || undefined,
    shipping: params.shipping || undefined,
    email: params.email || undefined,
    page: params.page ? Number(params.page) : 1,
  };
  const { orders, meta } = await listOrders({ session, store }, filters);

  return (
    <div>
      <PageHeader
        title="Orders"
        description="All orders placed in this store."
      />
      <Card>
        <form
          method="GET"
          className="flex flex-wrap items-end gap-3 border-b border-ink-100 px-5 py-4"
        >
          <div className="w-56">
            <label className="mb-1 block text-xs font-medium text-ink-500">
              Customer email
            </label>
            <Input
              name="email"
              defaultValue={params.email ?? ""}
              placeholder="Search by email"
            />
          </div>
          <FilterSelect
            label="Status"
            name="status"
            options={STATUS_OPTIONS}
            value={params.status}
          />
          <FilterSelect
            label="Payment"
            name="payment"
            options={PAYMENT_OPTIONS}
            value={params.payment}
          />
          <FilterSelect
            label="Shipping"
            name="shipping"
            options={SHIPPING_OPTIONS}
            value={params.shipping}
          />
          <Button type="submit" variant="secondary">
            Apply
          </Button>
        </form>

        {orders.length > 0 ? (
          <Table
            headers={["Order", "Customer", "Status", "Payment", "Shipping", "Total"]}
          >
            {orders.map((order) => (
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
                <td className="px-5 py-3">
                  <StatusBadge status={order.shipping} />
                </td>
                <td className="px-5 py-3 font-medium">{order.total ?? "—"}</td>
              </tr>
            ))}
          </Table>
        ) : (
          <EmptyState
            title="No orders found"
            description="Try adjusting the filters."
          />
        )}
        <Pagination meta={meta} basePath="/orders" searchParams={params} />
      </Card>
    </div>
  );
}

function FilterSelect({
  label,
  name,
  options,
  value,
}: {
  label: string;
  name: string;
  options: string[];
  value?: string;
}) {
  return (
    <div>
      <label className="mb-1 block text-xs font-medium text-ink-500">
        {label}
      </label>
      <Select name={name} defaultValue={value ?? ""}>
        {options.map((option) => (
          <option key={option} value={option}>
            {option === "" ? "Any" : option}
          </option>
        ))}
      </Select>
    </div>
  );
}
