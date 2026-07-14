import Link from "next/link";
import { ChevronRight, Home } from "lucide-react";
import { cn } from "@/lib/utils";

export type BreadcrumbItem = {
  label: string;
  href?: string;
};

export type BreadcrumbProps = {
  items: BreadcrumbItem[];
  showHome?: boolean;
  homeHref?: string;
  className?: string;
};

export function Breadcrumb({
  items,
  showHome = true,
  homeHref = "/",
  className,
}: BreadcrumbProps) {
  const allItems: BreadcrumbItem[] = showHome
    ? [{ label: "Home", href: homeHref }, ...items]
    : items;

  return (
    <nav aria-label="Breadcrumb" className={cn("flex items-center", className)}>
      <ol className="flex flex-wrap items-center gap-1">
        {allItems.map((item, index) => {
          const isLast = index === allItems.length - 1;

          return (
            <li key={index} className="flex items-center gap-1">
              {index === 0 && showHome ? (
                item.href && !isLast ? (
                  <Link
                    href={item.href}
                    aria-label="Home"
                    className="text-ink-400 transition-colors hover:text-ink-600"
                  >
                    <Home size={14} />
                  </Link>
                ) : (
                  <span className="text-ink-400">
                    <Home size={14} />
                  </span>
                )
              ) : item.href && !isLast ? (
                <Link
                  href={item.href}
                  className="text-sm text-ink-500 transition-colors hover:text-ink-900"
                >
                  {item.label}
                </Link>
              ) : (
                <span
                  aria-current={isLast ? "page" : undefined}
                  className={cn(
                    "text-sm",
                    isLast ? "font-medium text-ink-900" : "text-ink-500",
                  )}
                >
                  {item.label}
                </span>
              )}

              {!isLast && (
                <ChevronRight
                  size={14}
                  className="shrink-0 text-ink-300"
                  aria-hidden="true"
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
