"use client";

import { useState } from "react";
import type { CatalogProduct } from "@/lib/ep/shop";
import { addToCartAction } from "@/lib/actions/shop";
import { Button } from "@/components/ui";
import { Price, Thumbnail } from "./product-ui";
import { QuickViewModal } from "./QuickViewModal";

export function ProductCard({
  product,
  selectedCartId,
  onAdded,
  onError,
}: {
  product: CatalogProduct;
  selectedCartId: string | null;
  onAdded: () => void;
  onError: (message: string) => void;
}) {
  const [quickViewOpen, setQuickViewOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  const needsQuickView = product.hasVariations || product.isBundle;

  const badges = [
    product.hasVariations ? { key: "variation", label: "Variations" } : null,
    product.isBundle ? { key: "bundle", label: "Bundle" } : null,
    product.commodityType === "digital"
      ? { key: "digital", label: "Digital" }
      : null,
  ].filter((badge): badge is { key: string; label: string } => !!badge);

  const addSimple = async () => {
    if (!selectedCartId) {
      onError("Select (or create) a cart first, then add products to it.");
      return;
    }
    setAdding(true);
    const result = await addToCartAction(selectedCartId, product.id, 1);
    setAdding(false);
    if (!result.ok) {
      onError(result.error);
      return;
    }
    onAdded();
  };

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-ink-200 bg-white transition-shadow hover:shadow-md">
      <div className="relative">
        <Thumbnail
          imageHref={product.imageHref}
          name={product.name}
          className="h-40 w-full"
        />
        {badges.map((badge, index) => (
          <span
            key={badge.key}
            className="absolute left-2 rounded-md bg-ink-950/80 px-2 py-0.5 text-[11px] font-semibold text-white"
            style={{ top: `${0.5 + index * 1.6}rem` }}
          >
            {badge.label}
          </span>
        ))}
      </div>

      <div className="flex flex-1 flex-col gap-1.5 p-4">
        <h3 className="line-clamp-2 text-sm font-medium text-ink-900">
          {product.name ?? "Unnamed product"}
        </h3>
        {product.sku ? (
          <p className="text-xs text-ink-400">{product.sku}</p>
        ) : null}
        {product.description ? (
          <p className="line-clamp-1 text-xs text-ink-500">
            {product.description}
          </p>
        ) : null}

        <div className="mt-auto flex items-center justify-between pt-2">
          <Price
            formatted={product.price}
            originalFormatted={product.originalPrice}
            className="text-sm"
          />
          {needsQuickView ? (
            <Button size="sm" onClick={() => setQuickViewOpen(true)}>
              Quick view
            </Button>
          ) : (
            <Button size="sm" disabled={adding} onClick={addSimple}>
              {adding ? "Adding…" : "Add to cart"}
            </Button>
          )}
        </div>
      </div>

      {quickViewOpen ? (
        <QuickViewModal
          product={product}
          selectedCartId={selectedCartId}
          onClose={() => setQuickViewOpen(false)}
          onAdded={() => {
            setQuickViewOpen(false);
            onAdded();
          }}
          onError={onError}
        />
      ) : null}
    </article>
  );
}
