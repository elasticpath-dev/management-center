"use client";

import { useEffect, useState } from "react";
import type { CatalogProduct } from "@/lib/ep/shop";
import { browseProductsAction } from "@/lib/actions/shop";
import { Button, Card, Input, Spinner } from "@/components/ui";
import { ProductCard } from "./ProductCard";

export function CatalogTab({
  selectedCartId,
  onAdded,
  onError,
}: {
  selectedCartId: string | null;
  onAdded: () => void;
  onError: (message: string) => void;
}) {
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [products, setProducts] = useState<CatalogProduct[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    setProducts(null);
    browseProductsAction({ search: query || undefined, page }).then((result) => {
      if (cancelled) return;
      if (result.ok && result.data) {
        setProducts(result.data.products);
        setTotalPages(result.data.totalPages);
      } else if (!result.ok) {
        onError(result.error);
        setProducts([]);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [query, page, onError]);

  return (
    <Card>
      <form
        className="flex items-center gap-3 border-b border-ink-100 px-5 py-4"
        onSubmit={(event) => {
          event.preventDefault();
          setPage(1);
          setQuery(search);
        }}
      >
        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search products by name"
          className="max-w-xs"
        />
        <Button type="submit" variant="secondary" size="sm">
          Search
        </Button>
        {!selectedCartId ? (
          <span className="ml-auto text-xs text-amber-700">
            No cart selected — items cannot be added yet.
          </span>
        ) : null}
      </form>

      {products === null ? (
        <div className="flex justify-center py-16">
          <Spinner />
        </div>
      ) : products.length === 0 ? (
        <p className="px-5 py-16 text-center text-sm text-ink-500">
          No products found in this account&apos;s catalog.
        </p>
      ) : (
        <ul className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => (
            <li key={product.id}>
              <ProductCard
                product={product}
                selectedCartId={selectedCartId}
                onAdded={onAdded}
                onError={onError}
              />
            </li>
          ))}
        </ul>
      )}

      {totalPages > 1 ? (
        <div className="flex items-center justify-between border-t border-ink-100 px-5 py-3 text-sm">
          <span className="text-ink-500">
            Page {page} of {totalPages}
          </span>
          <div className="flex gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((current) => current - 1)}
            >
              Previous
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => setPage((current) => current + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      ) : null}
    </Card>
  );
}
