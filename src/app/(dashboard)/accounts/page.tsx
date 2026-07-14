import Link from "next/link";
import { listAccounts } from "@/lib/ep/accounts";
import { requireContext } from "@/lib/session";
import { Pagination } from "@/components/Pagination";
import {
  Button,
  Card,
  EmptyState,
  Input,
  PageHeader,
  Table,
} from "@/components/ui";

export const metadata = { title: "Accounts" };

export default async function AccountsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const params = await searchParams;
  const { session, store } = await requireContext();
  const { accounts, meta } = await listAccounts(
    { session, store },
    {
      search: params.search || undefined,
      page: params.page ? Number(params.page) : 1,
    },
  );

  return (
    <div>
      <PageHeader
        title="Accounts"
        description="Business accounts (companies) registered in this store."
      />
      <Card>
        <form
          method="GET"
          className="flex items-end gap-3 border-b border-ink-100 px-5 py-4"
        >
          <div className="w-72">
            <label className="mb-1 block text-xs font-medium text-ink-500">
              Account name
            </label>
            <Input
              name="search"
              defaultValue={params.search ?? ""}
              placeholder="Search accounts"
            />
          </div>
          <Button type="submit" variant="secondary">
            Search
          </Button>
        </form>

        {accounts.length > 0 ? (
          <Table headers={["Name", "Legal name", "Registration ID", "Created"]}>
            {accounts.map((account) => (
              <tr key={account.id} className="hover:bg-ink-50">
                <td className="px-5 py-3">
                  <Link
                    href={`/accounts/${account.id}`}
                    className="font-medium text-brand-700 hover:text-brand-800"
                  >
                    {account.name}
                  </Link>
                </td>
                <td className="px-5 py-3 text-ink-600">
                  {account.legal_name ?? "—"}
                </td>
                <td className="px-5 py-3 text-ink-600">
                  {account.registration_id ?? "—"}
                </td>
                <td className="px-5 py-3 text-ink-500">
                  {account.created_at
                    ? new Date(account.created_at).toLocaleDateString()
                    : "—"}
                </td>
              </tr>
            ))}
          </Table>
        ) : (
          <EmptyState
            title="No accounts found"
            description="Try a different search."
          />
        )}
        <Pagination meta={meta} basePath="/accounts" searchParams={params} />
      </Card>
    </div>
  );
}
