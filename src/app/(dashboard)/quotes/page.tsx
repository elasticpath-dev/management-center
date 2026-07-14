import Link from "next/link";
import { listQuotes } from "@/lib/ep/quotes";
import { requireContext } from "@/lib/session";
import { Pagination } from "@/components/Pagination";
import {
  Card,
  EmptyState,
  ErrorPanel,
  PageHeader,
  StatusBadge,
  Table,
} from "@/components/ui";

export const metadata = { title: "Quotes" };

export default async function QuotesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const params = await searchParams;
  const { session, store } = await requireContext();

  let quotes;
  let error: string | null = null;
  try {
    quotes = await listQuotes(
      { session, store },
      { page: params.page ? Number(params.page) : 1 },
    );
  } catch (err) {
    error =
      err instanceof Error
        ? err.message
        : "Quotes could not be loaded for this store.";
  }

  return (
    <div>
      <PageHeader
        title="Quotes"
        description="Quote requests raised by buyers in this store."
      />
      {error ? (
        <ErrorPanel
          message={`${error} — the Quote API may not be enabled on this store.`}
        />
      ) : (
        <Card>
          {quotes && quotes.quotes.length > 0 ? (
            <Table
              headers={["Quote", "Buyer", "Status", "Items", "Total", "Created"]}
            >
              {quotes.quotes.map((quote) => (
                <tr key={quote.id} className="hover:bg-ink-50">
                  <td className="px-5 py-3">
                    <Link
                      href={`/quotes/${quote.id}`}
                      className="font-medium text-brand-700 hover:text-brand-800"
                    >
                      {quote.name}
                    </Link>
                  </td>
                  <td className="px-5 py-3">
                    <p className="text-ink-900">{quote.buyerName ?? "—"}</p>
                    <p className="text-xs text-ink-500">{quote.buyerEmail}</p>
                  </td>
                  <td className="px-5 py-3">
                    <StatusBadge status={quote.status} />
                  </td>
                  <td className="px-5 py-3">{quote.itemCount ?? "—"}</td>
                  <td className="px-5 py-3 font-medium">
                    {quote.total ?? "—"}
                  </td>
                  <td className="px-5 py-3 text-ink-500">
                    {quote.createdAt
                      ? new Date(quote.createdAt).toLocaleDateString()
                      : "—"}
                  </td>
                </tr>
              ))}
            </Table>
          ) : (
            <EmptyState
              title="No quotes yet"
              description="Quote requests raised by buyers will appear here."
            />
          )}
          {quotes ? (
            <Pagination
              meta={quotes.meta}
              basePath="/quotes"
              searchParams={params}
            />
          ) : null}
        </Card>
      )}
    </div>
  );
}
