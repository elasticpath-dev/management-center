"use client";

import { useCallback, useEffect, useState } from "react";
import clsx from "clsx";
import type {
  BundleComponentGroup,
  BundleOption,
  BundleSelections,
} from "@/lib/ep/shop";
import {
  addToCartAction,
  configureBundleAction,
} from "@/lib/actions/shop";
import { Button } from "@/components/ui";
import { Price, QuantitySelector, Thumbnail } from "./product-ui";

type OptionSelection = { productId: string; quantity: number };
type SelectionState = Record<string, OptionSelection[]>;
type OptionPrice = { price?: string; originalPrice?: string };

function buildInitialSelections(
  components: BundleComponentGroup[],
): SelectionState {
  const state: SelectionState = {};
  for (const component of components) {
    if (component.min === 0) {
      state[component.key] = [];
    } else {
      const defaults = component.options.filter((option) => option.isDefault);
      const rest = component.options.filter((option) => !option.isDefault);
      state[component.key] = [...defaults, ...rest]
        .slice(0, component.min)
        .map((option) => ({ productId: option.id, quantity: option.quantity }));
    }
  }
  return state;
}

function toSelections(state: SelectionState): BundleSelections {
  const result: BundleSelections = {};
  for (const [key, selections] of Object.entries(state)) {
    if (selections.length > 0) {
      result[key] = {};
      for (const selection of selections) {
        result[key][selection.productId] = selection.quantity;
      }
    }
  }
  return result;
}

export function BundleConfigurator({
  productId,
  components,
  initialPrice,
  initialOriginalPrice,
  selectedCartId,
  onAdded,
  onError,
}: {
  productId: string;
  components: BundleComponentGroup[];
  initialPrice?: string;
  initialOriginalPrice?: string;
  selectedCartId: string | null;
  onAdded: () => void;
  onError: (message: string) => void;
}) {
  const sorted = [...components].sort((a, b) => a.sortOrder - b.sortOrder);
  const [selections, setSelections] = useState<SelectionState>(() =>
    buildInitialSelections(sorted),
  );
  const [quantity, setQuantity] = useState(1);
  const [price, setPrice] = useState<string | undefined>(initialPrice);
  const [originalPrice, setOriginalPrice] = useState<string | undefined>(
    initialOriginalPrice,
  );
  const [optionPrices, setOptionPrices] = useState<Record<string, OptionPrice>>(
    () => {
      const prices: Record<string, OptionPrice> = {};
      for (const component of components) {
        for (const option of component.options) {
          if (option.price) {
            prices[option.id] = {
              price: option.price,
              originalPrice: option.originalPrice,
            };
          }
        }
      }
      return prices;
    },
  );
  const [pricing, setPricing] = useState(false);
  const [adding, setAdding] = useState(false);

  const reprice = useCallback(
    async (state: SelectionState) => {
      const selected = toSelections(state);
      if (Object.keys(selected).length === 0) return;
      setPricing(true);
      const result = await configureBundleAction(productId, selected);
      setPricing(false);
      if (result.ok && result.data) {
        setPrice(result.data.price);
        setOriginalPrice(result.data.originalPrice);
        setOptionPrices((previous) => {
          const updated = { ...previous };
          for (const [id, optionPrice] of Object.entries(
            result.data!.optionPrices,
          )) {
            if (optionPrice.price) updated[id] = optionPrice;
          }
          return updated;
        });
      }
      // Pricing failures are non-fatal — keep the seeded prices.
    },
    [productId],
  );

  useEffect(() => {
    const timer = setTimeout(() => void reprice(selections), 200);
    return () => clearTimeout(timer);
  }, [selections, reprice]);

  const toggleOption = (
    component: BundleComponentGroup,
    option: BundleOption,
  ) => {
    const { key, min, max } = component;
    setSelections((previous) => {
      const current = previous[key] ?? [];
      const isSelected = current.some((s) => s.productId === option.id);
      if (isSelected) {
        if (current.length <= min) return previous;
        return {
          ...previous,
          [key]: current.filter((s) => s.productId !== option.id),
        };
      }
      if (max === 1) {
        return {
          ...previous,
          [key]: [{ productId: option.id, quantity: option.quantity }],
        };
      }
      if (current.length >= max) return previous;
      return {
        ...previous,
        [key]: [...current, { productId: option.id, quantity: option.quantity }],
      };
    });
  };

  const changeOptionQuantity = (
    componentKey: string,
    optionProductId: string,
    nextQuantity: number,
  ) => {
    setSelections((previous) => ({
      ...previous,
      [componentKey]: (previous[componentKey] ?? []).map((selection) =>
        selection.productId === optionProductId
          ? { ...selection, quantity: nextQuantity }
          : selection,
      ),
    }));
  };

  const allRequired = sorted.every(
    (component) => (selections[component.key] ?? []).length >= component.min,
  );

  const addToCart = async () => {
    if (!selectedCartId) {
      onError("Select (or create) a cart first, then add products to it.");
      return;
    }
    setAdding(true);
    const result = await addToCartAction(
      selectedCartId,
      productId,
      quantity,
      toSelections(selections),
    );
    setAdding(false);
    if (!result.ok) {
      onError(result.error);
      return;
    }
    onAdded();
  };

  return (
    <div>
      <div
        className={clsx(
          "mb-4 transition-opacity",
          pricing ? "opacity-50" : "opacity-100",
        )}
      >
        <Price
          formatted={price}
          originalFormatted={originalPrice}
          className="text-lg"
        />
      </div>

      <div className="mb-5 space-y-4">
        {sorted.map((component) => {
          const currentSelections = selections[component.key] ?? [];
          const selectedCount = currentSelections.length;
          const atMax = selectedCount >= component.max;
          const satisfied = selectedCount >= component.min;
          const isMulti = component.max > 1;

          return (
            <div
              key={component.key}
              className="rounded-xl border border-ink-200 p-4"
            >
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-ink-900">
                  {component.name}
                </h3>
                <span className="text-xs text-ink-400">
                  {component.min === 0 ? "Optional" : "Required"}
                  {" · "}
                  {component.min === component.max
                    ? `select ${component.min}`
                    : `select ${component.min}–${component.max}`}
                  {isMulti ? ` · ${selectedCount}/${component.max}` : ""}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {component.options.map((option) => {
                  const selectedEntry = currentSelections.find(
                    (s) => s.productId === option.id,
                  );
                  const isSelected = !!selectedEntry;
                  const isDisabled = !isSelected && atMax && component.max > 1;
                  const canDeselect =
                    isSelected && selectedCount > component.min;
                  const clickable = isSelected ? canDeselect : !isDisabled;
                  const optionPrice = optionPrices[option.id];
                  const hasVariableQuantity =
                    option.min !== undefined &&
                    option.max !== undefined &&
                    option.max > option.min;

                  return (
                    <div
                      key={option.id}
                      role="button"
                      tabIndex={clickable ? 0 : -1}
                      aria-pressed={isSelected}
                      onClick={() =>
                        clickable && toggleOption(component, option)
                      }
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          if (clickable) toggleOption(component, option);
                        }
                      }}
                      className={clsx(
                        "relative flex select-none items-start gap-3 rounded-lg border-2 p-3 text-left transition-colors",
                        hasVariableQuantity && isSelected ? "pb-12" : "",
                        isSelected
                          ? "border-brand-500 bg-brand-50"
                          : isDisabled
                            ? "cursor-not-allowed border-ink-100 bg-ink-50 opacity-50"
                            : "cursor-pointer border-ink-200 hover:border-ink-300",
                      )}
                    >
                      {option.imageHref ? (
                        <Thumbnail
                          imageHref={option.imageHref}
                          name={option.name}
                          className="h-12 w-12 shrink-0 rounded-lg"
                        />
                      ) : null}
                      <div className="min-w-0 flex-1">
                        <p className="break-words text-sm font-medium text-ink-900">
                          {option.name}
                        </p>
                        {option.sku ? (
                          <p className="break-all text-xs text-ink-400">
                            {option.sku}
                          </p>
                        ) : null}
                        {optionPrice?.price ? (
                          <div className="mt-1">
                            <Price
                              formatted={optionPrice.price}
                              originalFormatted={optionPrice.originalPrice}
                              className="text-xs"
                            />
                          </div>
                        ) : option.quantity > 1 ? (
                          <p className="mt-0.5 text-xs text-ink-500">
                            Qty {option.quantity}
                          </p>
                        ) : null}
                      </div>

                      {isMulti ? (
                        <span
                          className={clsx(
                            "flex h-4 w-4 shrink-0 items-center justify-center rounded border-2 transition-colors",
                            isSelected
                              ? "border-brand-600 bg-brand-600"
                              : "border-ink-300",
                          )}
                        >
                          {isSelected ? (
                            <svg
                              viewBox="0 0 10 8"
                              className="h-2 w-2.5 text-white"
                            >
                              <path
                                d="M1 4l2.5 2.5L9 1"
                                stroke="currentColor"
                                strokeWidth="1.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                fill="none"
                              />
                            </svg>
                          ) : null}
                        </span>
                      ) : (
                        <span
                          className={clsx(
                            "h-4 w-4 shrink-0 rounded-full border-2 transition-colors",
                            isSelected
                              ? "border-brand-600 bg-brand-600"
                              : "border-ink-300",
                          )}
                        />
                      )}

                      {isSelected && hasVariableQuantity ? (
                        <div
                          className="absolute bottom-2 right-2"
                          onClick={(event) => event.stopPropagation()}
                          onKeyDown={(event) => event.stopPropagation()}
                        >
                          <QuantitySelector
                            value={selectedEntry?.quantity ?? option.quantity}
                            onChange={(nextQuantity) =>
                              changeOptionQuantity(
                                component.key,
                                option.id,
                                nextQuantity,
                              )
                            }
                            min={option.min!}
                            max={option.max!}
                          />
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>

              {!satisfied && component.min > 0 ? (
                <p className="mt-2 text-xs text-amber-600">
                  Select at least {component.min} option
                  {component.min === 1 ? "" : "s"}.
                </p>
              ) : null}
            </div>
          );
        })}
      </div>

      <div className="flex items-center gap-3">
        <QuantitySelector value={quantity} onChange={setQuantity} min={1} />
        <Button
          className="flex-1"
          disabled={!allRequired || adding}
          onClick={addToCart}
        >
          {adding ? "Adding…" : "Add bundle to cart"}
        </Button>
      </div>
    </div>
  );
}
