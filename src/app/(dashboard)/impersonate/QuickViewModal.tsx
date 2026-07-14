"use client";

import { useEffect, useState } from "react";
import clsx from "clsx";
import type { CatalogProduct, ProductDetail } from "@/lib/ep/shop";
import {
  addToCartAction,
  getProductDetailAction,
  listChildProductsAction,
} from "@/lib/actions/shop";
import { Button, Spinner } from "@/components/ui";
import { Price, QuantitySelector, Thumbnail } from "./product-ui";
import { BundleConfigurator } from "./BundleConfigurator";

export function QuickViewModal({
  product,
  selectedCartId,
  onClose,
  onAdded,
  onError,
}: {
  product: CatalogProduct;
  selectedCartId: string | null;
  onClose: () => void;
  onAdded: () => void;
  onError: (message: string) => void;
}) {
  const [detail, setDetail] = useState<ProductDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getProductDetailAction(product.id).then((result) => {
      setLoading(false);
      if (result.ok) {
        setDetail(result.data ?? null);
      } else {
        setError(result.error);
      }
    });
  }, [product.id]);

  const isParent =
    detail?.productType === "parent" ||
    (!!detail?.variationMatrix &&
      Object.keys(detail.variationMatrix).length > 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink-950/50 p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[85vh] w-full max-w-3xl overflow-y-auto rounded-xl bg-white shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-ink-100 bg-white px-6 py-4">
          <h2 className="text-base font-semibold text-ink-950">
            {detail?.name ?? product.name ?? "Product"}
          </h2>
          <button
            onClick={onClose}
            className="text-ink-400 hover:text-ink-600"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        <div className="px-6 py-5">
          {loading ? (
            <div className="flex justify-center py-16">
              <Spinner />
            </div>
          ) : error ? (
            <p className="py-10 text-center text-sm text-red-600">{error}</p>
          ) : detail?.isBundle && detail.components?.length ? (
            <div>
              <ProductSummary detail={detail} />
              <BundleConfigurator
                productId={detail.id}
                components={detail.components}
                initialPrice={detail.price}
                initialOriginalPrice={detail.originalPrice}
                selectedCartId={selectedCartId}
                onAdded={onAdded}
                onError={onError}
              />
            </div>
          ) : detail && isParent ? (
            <div>
              <ProductSummary detail={detail} />
              <ChildProductList
                parentProductId={detail.id}
                selectedCartId={selectedCartId}
                onAdded={onAdded}
                onError={onError}
              />
            </div>
          ) : detail ? (
            <SimpleProductView
              detail={detail}
              selectedCartId={selectedCartId}
              onAdded={onAdded}
              onError={onError}
            />
          ) : (
            <p className="py-10 text-center text-sm text-ink-500">
              Product not found in the account&apos;s catalog.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function ProductSummary({ detail }: { detail: ProductDetail }) {
  return (
    <div className="mb-5 flex gap-5">
      <Thumbnail
        imageHref={detail.imageHref}
        name={detail.name}
        className="h-28 w-28 shrink-0 rounded-xl"
      />
      <div className="min-w-0">
        {detail.sku ? (
          <p className="text-xs text-ink-400">{detail.sku}</p>
        ) : null}
        {detail.description ? (
          <p className="mt-1 line-clamp-3 text-sm text-ink-600">
            {detail.description}
          </p>
        ) : null}
        {!detail.isBundle ? (
          <p className="mt-2 text-xs text-ink-500">
            Choose a variant below to add it to the cart.
          </p>
        ) : null}
      </div>
    </div>
  );
}

// All child products of a parent, each addable on its own.
function ChildProductList({
  parentProductId,
  selectedCartId,
  onAdded,
  onError,
}: {
  parentProductId: string;
  selectedCartId: string | null;
  onAdded: () => void;
  onError: (message: string) => void;
}) {
  const [children, setChildren] = useState<CatalogProduct[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listChildProductsAction(parentProductId).then((result) => {
      if (result.ok) {
        setChildren(result.data ?? []);
      } else {
        setError(result.error);
        setChildren([]);
      }
    });
  }, [parentProductId]);

  if (children === null) {
    return (
      <div className="flex justify-center py-12">
        <Spinner />
      </div>
    );
  }
  if (error) {
    return <p className="py-8 text-center text-sm text-red-600">{error}</p>;
  }
  if (children.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-ink-500">
        No variants of this product are published in the account&apos;s
        catalog.
      </p>
    );
  }

  return (
    <ul className="divide-y divide-ink-100 rounded-xl border border-ink-200">
      {children.map((child) => (
        <ChildProductRow
          key={child.id}
          child={child}
          selectedCartId={selectedCartId}
          onAdded={onAdded}
          onError={onError}
        />
      ))}
    </ul>
  );
}

function ChildProductRow({
  child,
  selectedCartId,
  onAdded,
  onError,
}: {
  child: CatalogProduct;
  selectedCartId: string | null;
  onAdded: () => void;
  onError: (message: string) => void;
}) {
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);

  const add = async () => {
    if (!selectedCartId) {
      onError("Select (or create) a cart first, then add products to it.");
      return;
    }
    setAdding(true);
    const result = await addToCartAction(selectedCartId, child.id, quantity);
    setAdding(false);
    if (!result.ok) {
      onError(result.error);
      return;
    }
    onAdded();
  };

  return (
    <li className="flex items-center gap-4 px-4 py-3">
      <Thumbnail
        imageHref={child.imageHref}
        name={child.name}
        className="h-14 w-14 shrink-0 rounded-lg"
      />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-ink-900">
          {child.name ?? "Variant"}
        </p>
        {child.sku ? (
          <p className="truncate text-xs text-ink-400">{child.sku}</p>
        ) : null}
        <div className="mt-0.5">
          <Price
            formatted={child.price}
            originalFormatted={child.originalPrice}
            className="text-sm"
          />
        </div>
      </div>
      <QuantitySelector value={quantity} onChange={setQuantity} min={1} />
      <Button size="sm" disabled={adding} onClick={add}>
        {adding ? "Adding…" : "Add"}
      </Button>
    </li>
  );
}

function SimpleProductView({
  detail,
  selectedCartId,
  onAdded,
  onError,
}: {
  detail: ProductDetail;
  selectedCartId: string | null;
  onAdded: () => void;
  onError: (message: string) => void;
}) {
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);

  const addToCart = async () => {
    if (!selectedCartId) {
      onError("Select (or create) a cart first, then add products to it.");
      return;
    }
    setAdding(true);
    const result = await addToCartAction(selectedCartId, detail.id, quantity);
    setAdding(false);
    if (!result.ok) {
      onError(result.error);
      return;
    }
    onAdded();
  };

  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
      <Thumbnail
        imageHref={detail.imageHref}
        name={detail.name}
        className={clsx(
          "aspect-square w-full rounded-xl border border-ink-100 bg-ink-50",
        )}
      />
      <div className="flex flex-col gap-4">
        {detail.sku ? (
          <p className="-mb-3 text-xs text-ink-400">{detail.sku}</p>
        ) : null}
        <Price
          formatted={detail.price}
          originalFormatted={detail.originalPrice}
          className="text-lg"
        />
        {detail.description ? (
          <p className="line-clamp-4 text-sm text-ink-600">
            {detail.description}
          </p>
        ) : null}
        <div className="mt-auto flex items-center gap-3 pt-2">
          <QuantitySelector value={quantity} onChange={setQuantity} min={1} />
          <Button className="flex-1" disabled={adding} onClick={addToCart}>
            {adding ? "Adding…" : "Add to cart"}
          </Button>
        </div>
      </div>
    </div>
  );
}
