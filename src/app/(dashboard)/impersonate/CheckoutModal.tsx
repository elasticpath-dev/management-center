"use client";

import { useEffect, useState } from "react";
import type { AccountAddress, CartSummary } from "@/lib/ep/shop";
import { checkoutAction, listAddressesAction } from "@/lib/actions/shop";
import { Button, ErrorPanel, Input, Spinner } from "@/components/ui";

export function CheckoutModal({
  cart,
  accountName,
  onClose,
  onComplete,
}: {
  cart: CartSummary;
  accountName: string;
  onClose: () => void;
  onComplete: (orderId: string) => void;
}) {
  const [addresses, setAddresses] = useState<AccountAddress[] | null>(null);
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(
    null,
  );
  const [poNumber, setPoNumber] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [orderId, setOrderId] = useState<string | null>(null);

  useEffect(() => {
    listAddressesAction().then((result) => {
      if (result.ok) {
        const list = result.data ?? [];
        setAddresses(list);
        if (list.length > 0) setSelectedAddressId(list[0].id);
      } else {
        setError(result.error);
        setAddresses([]);
      }
    });
  }, []);

  const submit = async () => {
    const address = addresses?.find((a) => a.id === selectedAddressId);
    if (!address) {
      setError("Select a delivery address. The account needs at least one address.");
      return;
    }
    setSubmitting(true);
    setError(null);
    const result = await checkoutAction({
      cartId: cart.id,
      address,
      purchaseOrderNumber: poNumber || undefined,
    });
    setSubmitting(false);
    if (result.ok && result.data) {
      setOrderId(result.data.orderId);
    } else if (!result.ok) {
      setError(result.error);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-950/50 p-4">
      <div className="w-full max-w-lg rounded-xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-ink-100 px-6 py-4">
          <h2 className="text-base font-semibold text-ink-950">
            {orderId ? "Order placed" : "Checkout"}
          </h2>
          <button
            onClick={orderId ? () => onComplete(orderId) : onClose}
            className="text-ink-400 hover:text-ink-600"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {orderId ? (
          <div className="px-6 py-8 text-center">
            <p className="text-sm text-ink-700">
              Order{" "}
              <span className="font-semibold">
                {orderId.slice(0, 8).toUpperCase()}
              </span>{" "}
              was placed for {accountName} with a manual payment authorization.
            </p>
            <Button className="mt-6" onClick={() => onComplete(orderId)}>
              Done
            </Button>
          </div>
        ) : (
          <div className="space-y-5 px-6 py-5">
            <div className="rounded-lg bg-ink-50 px-4 py-3 text-sm">
              <p className="font-medium text-ink-900">
                {cart.name ?? "Cart"} · {cart.itemCount} item
                {cart.itemCount === 1 ? "" : "s"}
              </p>
              <p className="text-ink-500">
                Total <span className="font-semibold">{cart.total}</span> ·
                billed to {accountName}
              </p>
            </div>

            <div>
              <p className="mb-2 text-sm font-medium text-ink-700">
                Delivery address
              </p>
              {addresses === null ? (
                <Spinner />
              ) : addresses.length === 0 ? (
                <p className="text-sm text-amber-700">
                  This account has no saved addresses. Add one in the
                  storefront or Commerce Manager first.
                </p>
              ) : (
                <ul className="space-y-2">
                  {addresses.map((address) => (
                    <li key={address.id}>
                      <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-ink-200 px-4 py-3 text-sm has-checked:border-brand-500 has-checked:bg-brand-50">
                        <input
                          type="radio"
                          name="address"
                          checked={selectedAddressId === address.id}
                          onChange={() => setSelectedAddressId(address.id)}
                          className="mt-0.5"
                        />
                        <span>
                          <span className="font-medium text-ink-900">
                            {[address.first_name, address.last_name]
                              .filter(Boolean)
                              .join(" ") || "Address"}
                          </span>
                          <span className="block text-ink-500">
                            {[
                              address.line_1,
                              address.city,
                              address.postcode,
                              address.country,
                            ]
                              .filter(Boolean)
                              .join(", ")}
                          </span>
                        </span>
                      </label>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-ink-700">
                Purchase order number{" "}
                <span className="font-normal text-ink-400">(optional)</span>
              </label>
              <Input
                value={poNumber}
                onChange={(event) => setPoNumber(event.target.value)}
                placeholder="PO-12345"
              />
              <p className="mt-1.5 text-xs text-ink-500">
                Payment is recorded as a manual authorization for offline
                settlement.
              </p>
            </div>

            {error ? <ErrorPanel message={error} /> : null}

            <div className="flex justify-end gap-2 pb-1">
              <Button variant="secondary" onClick={onClose}>
                Cancel
              </Button>
              <Button
                disabled={submitting || !selectedAddressId}
                onClick={submit}
              >
                {submitting ? "Placing order…" : "Place order"}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
