"use client";

import { useState } from "react";
import clsx from "clsx";
import type { CartSummary } from "@/lib/ep/shop";
import {
  addCartDiscountAction,
  addItemDiscountAction,
  removeCartDiscountAction,
  removeItemDiscountAction,
  setPriceOverrideAction,
  updateCartItemAction,
} from "@/lib/actions/shop";
import { Button, Card } from "@/components/ui";

export function CartPanel({
  cart,
  hasSelection,
  onChanged,
  onCheckout,
  onError,
}: {
  cart: CartSummary | null;
  hasSelection: boolean;
  onChanged: () => void;
  onCheckout: () => void;
  onError: (message: string) => void;
}) {
  const [togglingOverride, setTogglingOverride] = useState(false);
  const [discountTarget, setDiscountTarget] = useState<
    | { kind: "cart" }
    | { kind: "item"; itemId: string; itemName?: string; baseCents?: number }
    | null
  >(null);

  const changeQuantity = async (itemId: string, quantity: number) => {
    if (!cart) return;
    const result = await updateCartItemAction(cart.id, itemId, quantity);
    if (!result.ok) {
      onError(result.error);
      return;
    }
    onChanged();
  };

  const togglePriceOverride = async () => {
    if (!cart) return;
    setTogglingOverride(true);
    const result = await setPriceOverrideAction(
      cart.id,
      !cart.customDiscountsEnabled,
    );
    setTogglingOverride(false);
    if (!result.ok) {
      onError(result.error);
      return;
    }
    onChanged();
  };

  const removeCartDiscount = async (discountId: string) => {
    if (!cart) return;
    const result = await removeCartDiscountAction(cart.id, discountId);
    if (!result.ok) {
      onError(result.error);
      return;
    }
    onChanged();
  };

  return (
    <Card className="sticky top-6">
      <div className="border-b border-ink-100 px-5 py-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-ink-900">
              {cart ? (cart.name ?? "Selected cart") : "Cart"}
            </h2>
            <p className="mt-0.5 text-xs text-ink-500">
              {cart
                ? `${cart.itemCount} item${cart.itemCount === 1 ? "" : "s"}`
                : hasSelection
                  ? "Loading…"
                  : "Select a cart to see its contents."}
            </p>
          </div>
          {cart ? (
            <button
              onClick={togglePriceOverride}
              disabled={togglingOverride}
              className={clsx(
                "shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors",
                cart.customDiscountsEnabled
                  ? "bg-brand-100 text-brand-800 hover:bg-brand-200"
                  : "bg-ink-100 text-ink-600 hover:bg-ink-200",
              )}
              title={
                cart.customDiscountsEnabled
                  ? "Disable price override"
                  : "Enable price override"
              }
            >
              {togglingOverride
                ? "…"
                : cart.customDiscountsEnabled
                  ? "Price override on"
                  : "Price override off"}
            </button>
          ) : null}
        </div>
      </div>

      {cart ? (
        <>
          {cart.items.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-ink-500">
              This cart is empty. Add products from the catalog tab.
            </p>
          ) : (
            <ul className="max-h-96 divide-y divide-ink-100 overflow-y-auto">
              {cart.items.map((item) => (
                <li key={item.id} className="px-5 py-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink-900">
                        {item.name ?? item.sku ?? "Item"}
                      </p>
                      <p className="text-xs text-ink-500">
                        {item.unitPrice ?? ""} each
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      {item.originalTotal &&
                      item.originalTotal !== item.total ? (
                        <p className="text-xs text-ink-400 line-through">
                          {item.originalTotal}
                        </p>
                      ) : null}
                      <p className="text-sm font-medium text-ink-900">
                        {item.total ?? ""}
                      </p>
                    </div>
                  </div>

                  {item.bundleComponents && item.bundleComponents.length > 0 && (
                    <div className="mt-2 divide-y divide-ink-100 overflow-hidden rounded-lg border border-ink-100 bg-ink-50">
                      {item.bundleComponents.map((component, index) => (
                        <div
                          key={index}
                          className="flex items-start justify-between gap-3 px-3 py-2"
                        >
                          <div className="min-w-0">
                            <p className="mb-0.5 text-[10px] font-semibold uppercase leading-none tracking-wider text-ink-400">
                              {component.componentName}
                            </p>
                            <p className="line-clamp-2 text-xs leading-snug text-ink-700">
                              {component.productName}
                            </p>
                          </div>
                          <div className="shrink-0 text-right">
                            <p className="text-xs font-semibold text-ink-700">
                              ×{component.quantity}
                            </p>
                            {component.unitPrice && (
                              <p className="text-[11px] leading-tight text-ink-400">
                                {component.unitPrice}
                              </p>
                            )}
                            {component.lineTotal && component.quantity > 1 && (
                              <p className="text-[11px] font-medium leading-tight text-ink-600">
                                {component.lineTotal}
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {item.customDiscounts?.map((discount) => (
                    <DiscountRow
                      key={discount.id}
                      description={discount.description}
                      amount={discount.amount}
                      onRemove={async () => {
                        const result = await removeItemDiscountAction(
                          cart.id,
                          item.id,
                          discount.id,
                        );
                        if (!result.ok) {
                          onError(result.error);
                          return;
                        }
                        onChanged();
                      }}
                    />
                  ))}

                  <div className="mt-2 flex items-center gap-2">
                    <QuantityButton
                      label="−"
                      onClick={() => changeQuantity(item.id, item.quantity - 1)}
                    />
                    <span className="w-8 text-center text-sm">
                      {item.quantity}
                    </span>
                    <QuantityButton
                      label="+"
                      onClick={() => changeQuantity(item.id, item.quantity + 1)}
                    />
                    {cart.customDiscountsEnabled ? (
                      <button
                        onClick={() =>
                          setDiscountTarget({
                            kind: "item",
                            itemId: item.id,
                            itemName: item.name ?? item.sku,
                            baseCents: item.totalCents,
                          })
                        }
                        className="text-xs font-medium text-brand-700 hover:text-brand-800"
                      >
                        Discount
                      </button>
                    ) : null}
                    <button
                      className="ml-auto text-xs font-medium text-red-600 hover:text-red-700"
                      onClick={() => changeQuantity(item.id, 0)}
                    >
                      Remove
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <div className="border-t border-ink-100 px-5 py-4">
            {cart.customDiscountsEnabled || cart.customDiscounts.length > 0 ? (
              <div className="mb-3">
                {cart.customDiscounts.length > 0 ? (
                  <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-ink-400">
                    Cart discounts
                  </p>
                ) : null}
                {cart.customDiscounts.map((discount) => (
                  <DiscountRow
                    key={discount.id}
                    description={discount.description ?? "Cart discount"}
                    amount={discount.amount}
                    onRemove={() => removeCartDiscount(discount.id)}
                  />
                ))}
                {cart.customDiscountsEnabled ? (
                  <button
                    onClick={() => setDiscountTarget({ kind: "cart" })}
                    className="mt-1 text-xs font-medium text-brand-700 hover:text-brand-800"
                  >
                    + Add cart discount
                  </button>
                ) : null}
              </div>
            ) : null}

            <div className="mb-3 flex items-center justify-between text-sm">
              <span className="text-ink-500">Total</span>
              <span className="flex items-baseline gap-2">
                {cart.originalTotal && cart.originalTotal !== cart.total ? (
                  <span className="text-xs text-ink-400 line-through">
                    {cart.originalTotal}
                  </span>
                ) : null}
                <span className="text-base font-semibold text-ink-950">
                  {cart.total ?? "—"}
                </span>
              </span>
            </div>
            <Button
              className="w-full"
              disabled={cart.items.length === 0}
              onClick={onCheckout}
            >
              Checkout
            </Button>
          </div>

          {discountTarget ? (
            <DiscountModal
              target={discountTarget}
              cartTotalCents={cart.totalCents}
              onClose={() => setDiscountTarget(null)}
              onSubmit={async (values) => {
                const result =
                  discountTarget.kind === "cart"
                    ? await addCartDiscountAction(cart.id, values)
                    : await addItemDiscountAction(
                        cart.id,
                        discountTarget.itemId,
                        values,
                      );
                if (!result.ok) {
                  onError(result.error);
                  return;
                }
                setDiscountTarget(null);
                onChanged();
              }}
            />
          ) : null}
        </>
      ) : null}
    </Card>
  );
}

function DiscountRow({
  description,
  amount,
  onRemove,
}: {
  description?: string;
  amount?: string;
  onRemove: () => void;
}) {
  return (
    <div className="mt-2 flex items-center justify-between gap-2 rounded-lg bg-brand-50 px-3 py-1.5 text-xs">
      <span className="min-w-0 truncate text-brand-900">
        {description ?? "Discount"}
      </span>
      <span className="flex shrink-0 items-center gap-2">
        {amount ? (
          <span className="font-medium text-brand-800">{amount}</span>
        ) : null}
        <button
          onClick={onRemove}
          className="text-brand-700 hover:text-red-600"
          aria-label="Remove discount"
        >
          ✕
        </button>
      </span>
    </div>
  );
}

function DiscountModal({
  target,
  cartTotalCents,
  onClose,
  onSubmit,
}: {
  target:
    | { kind: "cart" }
    | { kind: "item"; itemId: string; itemName?: string; baseCents?: number };
  cartTotalCents?: number;
  onClose: () => void;
  onSubmit: (values: {
    description: string;
    amountCents: number;
  }) => Promise<void>;
}) {
  const [mode, setMode] = useState<"amount" | "percentage">("amount");
  const [value, setValue] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const baseCents =
    target.kind === "cart" ? cartTotalCents : target.baseCents;
  const percentageAvailable = baseCents !== undefined && baseCents > 0;

  const parsedValue = Number.parseFloat(value || "0");
  // The custom discount API only accepts an amount, so percentage-off is
  // converted against the current cart/item total.
  const amountCents =
    mode === "amount"
      ? Math.round(parsedValue * 100)
      : percentageAvailable
        ? Math.round((baseCents! * parsedValue) / 100)
        : 0;
  const valid =
    description.trim().length > 0 &&
    parsedValue > 0 &&
    amountCents > 0 &&
    (mode === "amount" || parsedValue <= 100);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink-950/50 p-4"
      onClick={onClose}
    >
      <form
        className="w-full max-w-sm rounded-xl bg-white shadow-xl"
        onClick={(event) => event.stopPropagation()}
        onSubmit={async (event) => {
          event.preventDefault();
          if (!valid) return;
          setSubmitting(true);
          await onSubmit({
            description: description.trim(),
            amountCents,
          });
          setSubmitting(false);
        }}
      >
        <div className="flex items-center justify-between border-b border-ink-100 px-5 py-4">
          <h2 className="text-sm font-semibold text-ink-950">
            {target.kind === "cart"
              ? "Add cart discount"
              : `Add item discount${target.itemName ? ` — ${target.itemName}` : ""}`}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="text-ink-400 hover:text-ink-600"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        <div className="space-y-4 px-5 py-4">
          <div className="flex gap-1 rounded-lg bg-ink-100 p-1">
            {(
              [
                ["amount", "Amount off"],
                ["percentage", "Percentage off"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                disabled={key === "percentage" && !percentageAvailable}
                onClick={() => setMode(key)}
                className={clsx(
                  "flex-1 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                  mode === key
                    ? "bg-white text-ink-950 shadow-sm"
                    : "text-ink-500 hover:text-ink-800",
                  key === "percentage" && !percentageAvailable
                    ? "cursor-not-allowed opacity-50"
                    : "",
                )}
              >
                {label}
              </button>
            ))}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-ink-600">
              {mode === "amount" ? "Amount off" : "Percentage off"}
            </label>
            <div className="relative">
              <input
                value={value}
                onChange={(event) => setValue(event.target.value)}
                placeholder={mode === "amount" ? "10.00" : "15"}
                inputMode="decimal"
                autoFocus
                className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-ink-400">
                {mode === "percentage" ? "%" : ""}
              </span>
            </div>
            {mode === "percentage" ? (
              <p className="mt-1.5 text-xs text-ink-500">
                {parsedValue > 0 && parsedValue <= 100
                  ? `Discount amount: ${(amountCents / 100).toFixed(2)} (${parsedValue}% of ${(baseCents! / 100).toFixed(2)})`
                  : `Percentage of the current ${target.kind === "cart" ? "cart" : "item"} total.`}
              </p>
            ) : null}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-ink-600">
              Reason
            </label>
            <input
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="e.g. loyalty credit, price match"
              className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-ink-100 px-5 py-4">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={!valid || submitting}>
            {submitting ? "Applying…" : "Apply discount"}
          </Button>
        </div>
      </form>
    </div>
  );
}

function QuantityButton({
  label,
  onClick,
}: {
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="flex h-6 w-6 items-center justify-center rounded-md border border-ink-200 text-sm text-ink-700 hover:bg-ink-50"
    >
      {label}
    </button>
  );
}
