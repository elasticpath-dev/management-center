import Link from "next/link";
import { notFound } from "next/navigation";
import { getAccountMember, listMemberships } from "@/lib/ep/accounts";
import { requireContext } from "@/lib/session";
import {
  Card,
  CardHeader,
  DescriptionList,
  EmptyState,
  Table,
} from "@/components/ui";
import { ImpersonateButton } from "@/components/ImpersonateButton";

export const metadata = { title: "Member detail" };

export default async function MemberDetailPage({
  params,
}: {
  params: Promise<{ memberId: string }>;
}) {
  const { memberId } = await params;
  const { session, store } = await requireContext();
  const ctx = { session, store };

  const member = await getAccountMember(ctx, memberId);
  if (!member) notFound();

  const memberships = await listMemberships(ctx, memberId).catch(() => []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            href="/members"
            className="text-xs font-medium text-ink-500 hover:text-ink-700"
          >
            ← Back to members
          </Link>
          <h1 className="mt-1 text-xl font-semibold text-ink-950">
            {member.name ?? "Unnamed member"}
          </h1>
          <p className="mt-1 text-sm text-ink-500">{member.email}</p>
        </div>
        <ImpersonateButton memberId={member.id} />
      </div>

      <Card className="px-5 py-4">
        <DescriptionList
          items={[
            { label: "Member ID", value: member.id },
            { label: "Email", value: member.email },
          ]}
        />
      </Card>

      <Card>
        <CardHeader
          title="Account memberships"
          description="Accounts this member can buy for. Impersonation mints a token per account."
        />
        {memberships.length > 0 ? (
          <Table headers={["Account", "Legal name"]}>
            {memberships.map((membership) => (
              <tr key={membership.accountId} className="hover:bg-ink-50">
                <td className="px-5 py-3">
                  <Link
                    href={`/accounts/${membership.accountId}`}
                    className="font-medium text-brand-700 hover:text-brand-800"
                  >
                    {membership.accountName ?? membership.accountId}
                  </Link>
                </td>
                <td className="px-5 py-3 text-ink-600">
                  {membership.legalName ?? "—"}
                </td>
              </tr>
            ))}
          </Table>
        ) : (
          <EmptyState title="This member has no account memberships" />
        )}
      </Card>
    </div>
  );
}
