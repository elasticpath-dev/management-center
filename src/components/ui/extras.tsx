// Console-specific building blocks that sit alongside the base UI kit.
import { Alert } from "./Alert";
import { Badge, type BadgeVariant } from "./Badge";

const STATUS_VARIANTS: Record<string, BadgeVariant> = {
  complete: "success",
  completed: "success",
  paid: "success",
  fulfilled: "success",
  accepted: "success",
  active: "info",
  processing: "info",
  authorized: "info",
  incomplete: "warning",
  pending: "warning",
  unpaid: "warning",
  unfulfilled: "warning",
  draft: "default",
  expired: "default",
  cancelled: "error",
  rejected: "error",
  refunded: "error",
};

export function StatusBadge({ status }: { status?: string }) {
  if (!status) return <span className="text-ink-400">—</span>;
  return (
    <Badge
      variant={STATUS_VARIANTS[status.toLowerCase()] ?? "default"}
      className="capitalize"
      dot
    >
      {status}
    </Badge>
  );
}

// Legacy error banner, now backed by Alert.
export function ErrorPanel({ message }: { message: string }) {
  return <Alert variant="error">{message}</Alert>;
}

export function Table({
  headers,
  children,
}: {
  headers: string[];
  children: React.ReactNode;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-ink-100 text-xs uppercase tracking-wide text-ink-500">
            {headers.map((header) => (
              <th key={header} className="px-5 py-3 font-medium">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-ink-100">{children}</tbody>
      </table>
    </div>
  );
}

export function EmptyState({
  title,
  description,
}: {
  title: string;
  description?: string;
}) {
  return (
    <div className="px-5 py-14 text-center">
      <p className="text-sm font-medium text-ink-700">{title}</p>
      {description ? (
        <p className="mt-1 text-sm text-ink-500">{description}</p>
      ) : null}
    </div>
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-xl font-semibold text-ink-950">{title}</h1>
        {description ? (
          <p className="mt-1 text-sm text-ink-500">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function DescriptionList({
  items,
}: {
  items: Array<{ label: string; value: React.ReactNode }>;
}) {
  return (
    <dl className="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2">
      {items.map((item) => (
        <div key={item.label}>
          <dt className="text-xs font-medium uppercase tracking-wide text-ink-500">
            {item.label}
          </dt>
          <dd className="mt-1 text-sm text-ink-900">{item.value ?? "—"}</dd>
        </div>
      ))}
    </dl>
  );
}
