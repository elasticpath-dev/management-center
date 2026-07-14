import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getAccount,
  listAccountMembersOfAccount,
} from "@/lib/ep/accounts";
import { listOrders } from "@/lib/ep/orders";
import { requireContext } from "@/lib/session";
import {
  Card,
  CardHeader,
  DescriptionList,
  EmptyState,
  StatusBadge,
  Table,
} from "@/components/ui";
import { ImpersonateButton } from "@/components/ImpersonateButton";

export const metadata = { title: "Account detail" };

export default async function AccountDetailPage({
  params,
}: {
  params: Promise<{ accountId: string }>;
}) {
  const { accountId } = await params;
  const { session, store } = await requireContext();
  const ctx = { session, store };

  const account = await getAccount(ctx, accountId);
  if (!account) notFound();

  const [members, orders] = await Promise.all([
    listAccountMembersOfAccount(ctx, accountId).catch(() => []),
    listOrders(ctx, { accountId }).catch(() => null),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/accounts"
          className="text-xs font-medium text-ink-500 hover:text-ink-700"
        >
          ← Back to accounts
        </Link>
        <h1 className="mt-1 text-xl font-semibold text-ink-950">
          {account.name}
        </h1>
      </div>

      <Card className="px-5 py-4">
        <DescriptionList
          items={[
            { label: "Account ID", value: account.id },
            { label: "Legal name", value: account.legal_name ?? "—" },
            {
              label: "Registration ID",
              value: account.registration_id ?? "—",
            },
            { label: "External ref", value: account.external_ref ?? "—" },
          ]}
        />
      </Card>

      <Card>
        <CardHeader
          title="Members"
          description="Account members who can buy on behalf of this account."
        />
        {members.length > 0 ? (
          <Table headers={["Name", "Email", ""]}>
            {members.map((member) => (
              <tr key={member.id} className="hover:bg-ink-50">
                <td className="px-5 py-3">
                  <Link
                    href={`/members/${member.id}`}
                    className="font-medium text-brand-700 hover:text-brand-800"
                  >
                    {member.name ?? "Unnamed member"}
                  </Link>
                </td>
                <td className="px-5 py-3 text-ink-600">{member.email}</td>
                <td className="px-5 py-3 text-right">
                  <ImpersonateButton memberId={member.id} size="sm" />
                </td>
              </tr>
            ))}
          </Table>
        ) : (
          <EmptyState title="No members are associated with this account" />
        )}
      </Card>

      <Card>
        <CardHeader title="Orders" description="Orders placed for this account." />
        {orders && orders.orders.length > 0 ? (
          <Table headers={["Order", "Status", "Payment", "Total"]}>
            {orders.orders.slice(0, 10).map((order) => (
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
              </tr>
            ))}
          </Table>
        ) : (
          <EmptyState title="No orders for this account yet" />
        )}
      </Card>
    </div>
  );
}
