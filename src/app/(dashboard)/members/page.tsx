import Link from "next/link";
import { listAccountMembers } from "@/lib/ep/accounts";
import { requireContext } from "@/lib/session";
import { Pagination } from "@/components/Pagination";
import { ImpersonateButton } from "@/components/ImpersonateButton";
import {
  Button,
  Card,
  EmptyState,
  Input,
  PageHeader,
  Table,
} from "@/components/ui";

export const metadata = { title: "Members" };

export default async function MembersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const params = await searchParams;
  const { session, store } = await requireContext();
  const { members, meta } = await listAccountMembers(
    { session, store },
    {
      search: params.search || undefined,
      page: params.page ? Number(params.page) : 1,
    },
  );

  return (
    <div>
      <PageHeader
        title="Account members"
        description="People who buy on behalf of accounts. Impersonate a member to order for them."
      />
      <Card>
        <form
          method="GET"
          className="flex items-end gap-3 border-b border-ink-100 px-5 py-4"
        >
          <div className="w-72">
            <label className="mb-1 block text-xs font-medium text-ink-500">
              Email
            </label>
            <Input
              name="search"
              defaultValue={params.search ?? ""}
              placeholder="Search by email"
            />
          </div>
          <Button type="submit" variant="secondary">
            Search
          </Button>
        </form>

        {members.length > 0 ? (
          <Table headers={["Name", "Email", "Created", ""]}>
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
                <td className="px-5 py-3 text-ink-500">
                  {member.created_at
                    ? new Date(member.created_at).toLocaleDateString()
                    : "—"}
                </td>
                <td className="px-5 py-3 text-right">
                  <ImpersonateButton memberId={member.id} size="sm" />
                </td>
              </tr>
            ))}
          </Table>
        ) : (
          <EmptyState
            title="No members found"
            description="Try a different search."
          />
        )}
        <Pagination meta={meta} basePath="/members" searchParams={params} />
      </Card>
    </div>
  );
}
