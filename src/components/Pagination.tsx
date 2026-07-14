import Link from "next/link";
import clsx from "clsx";
import type { PageMeta } from "@/lib/types";

export function Pagination({
  meta,
  basePath,
  searchParams = {},
}: {
  meta: PageMeta;
  basePath: string;
  searchParams?: Record<string, string | undefined>;
}) {
  if (meta.totalPages <= 1) return null;

  const pageHref = (page: number) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(searchParams)) {
      if (value && key !== "page") params.set(key, value);
    }
    if (page > 1) params.set("page", String(page));
    const query = params.toString();
    return query ? `${basePath}?${query}` : basePath;
  };

  const { currentPage, totalPages, totalResults } = meta;
  return (
    <div className="flex items-center justify-between border-t border-ink-100 px-5 py-3 text-sm text-ink-600">
      <p>
        Page {currentPage} of {totalPages}
        <span className="text-ink-400"> · {totalResults} results</span>
      </p>
      <div className="flex gap-2">
        <PaginationLink
          href={pageHref(currentPage - 1)}
          disabled={currentPage <= 1}
        >
          Previous
        </PaginationLink>
        <PaginationLink
          href={pageHref(currentPage + 1)}
          disabled={currentPage >= totalPages}
        >
          Next
        </PaginationLink>
      </div>
    </div>
  );
}

function PaginationLink({
  href,
  disabled,
  children,
}: {
  href: string;
  disabled: boolean;
  children: React.ReactNode;
}) {
  if (disabled) {
    return (
      <span className="cursor-not-allowed rounded-lg border border-ink-100 px-3 py-1.5 text-xs text-ink-300">
        {children}
      </span>
    );
  }
  return (
    <Link
      href={href}
      className={clsx(
        "rounded-lg border border-ink-200 px-3 py-1.5 text-xs font-medium text-ink-700 hover:bg-ink-50",
      )}
    >
      {children}
    </Link>
  );
}
