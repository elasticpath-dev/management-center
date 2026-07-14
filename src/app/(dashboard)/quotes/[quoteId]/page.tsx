import Link from "next/link";
import { notFound } from "next/navigation";
import { getQuote, getQuoteItems } from "@/lib/ep/quotes";
import { requireContext } from "@/lib/session";
import {
  Card,
  CardHeader,
  DescriptionList,
  EmptyState,
  StatusBadge,
  Table,
} from "@/components/ui";
import { QuoteActions } from "./QuoteActions";

export const metadata = { title: "Quote detail" };

export default async function QuoteDetailPage({
  params,
}: {
  params: Promise<{ quoteId: string }>;
}) {
  const { quoteId } = await params;
  const { session, store } = await requireContext();
  const ctx = { session, store };

  const quote = await getQuote(ctx, quoteId);
  if (!quote) notFound();
  const items = await getQuoteItems(ctx, quoteId).catch(() => []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            href="/quotes"
            className="text-xs font-medium text-ink-500 hover:text-ink-700"
          >
            ← Back to quotes
          </Link>
          <h1 className="mt-1 text-xl font-semibold text-ink-950">
            Quote {quote.name}
          </h1>
          <div className="mt-2">
            <StatusBadge status={quote.status} />
          </div>
        </div>
        <QuoteActions quoteId={quote.id} status={quote.status} />
      </div>

      <Card className="px-5 py-4">
        <DescriptionList
          items={[
            { label: "Quote ID", value: quote.id },
            { label: "Buyer", value: quote.buyerName ?? "—" },
            { label: "Buyer email", value: quote.buyerEmail ?? "—" },
            { label: "Description", value: quote.description ?? "—" },
            {
              label: "Created",
              value: quote.createdAt
                ? new Date(quote.createdAt).toLocaleString()
                : "—",
            },
            {
              label: "Updated",
              value: quote.updatedAt
                ? new Date(quote.updatedAt).toLocaleString()
                : "—",
            },
          ]}
        />
      </Card>

      <Card>
        <CardHeader title="Items" />
        {items.length > 0 ? (
          <Table headers={["Product", "SKU", "Qty", "Unit price", "Total"]}>
            {items.map((item) => (
              <tr key={item.id}>
                <td className="px-5 py-3 font-medium text-ink-900">
                  {item.name ?? "—"}
                </td>
                <td className="px-5 py-3 text-ink-500">{item.sku ?? "—"}</td>
                <td className="px-5 py-3">{item.quantity ?? "—"}</td>
                <td className="px-5 py-3">{item.unitPrice ?? "—"}</td>
                <td className="px-5 py-3 font-medium">{item.total ?? "—"}</td>
              </tr>
            ))}
          </Table>
        ) : (
          <EmptyState title="No items on this quote" />
        )}
        <div className="flex justify-end border-t border-ink-100 px-5 py-4">
          <div className="text-right">
            <p className="text-sm text-ink-500">Quote total</p>
            <p className="mt-0.5 text-base font-semibold text-ink-950">
              {quote.total ?? "—"}
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}
