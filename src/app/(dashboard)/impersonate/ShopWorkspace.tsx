"use client";

import clsx from "clsx";
import { useCallback, useEffect, useState, useTransition } from "react";
import { useSearchParams } from "next/navigation";
import type { ImpersonationSession } from "@/lib/types";
import type { CartSummary } from "@/lib/ep/shop";
import {
  createCartAction,
  deleteCartAction,
  getCartAction,
  listCartsAction,
} from "@/lib/actions/shop";
import { switchImpersonatedAccountAction } from "@/lib/actions/impersonation";
import { Button, Card, ErrorPanel, Select, Spinner } from "@/components/ui";
import { CartPanel } from "./CartPanel";
import { CatalogTab } from "./CatalogTab";
import { OrdersTab } from "./OrdersTab";
import { CheckoutModal } from "./CheckoutModal";

type Tab = "carts" | "catalog" | "orders";

function isTab(value: string | null): value is Tab {
  return value === "carts" || value === "catalog" || value === "orders";
}

export function ShopWorkspace({
  impersonation,
}: {
  impersonation: ImpersonationSession;
}) {
  const accounts = Object.values(impersonation.accounts);
  const selectedAccount = impersonation.accounts[impersonation.selected];

  // The active tab lives in the URL so it survives the remount that happens
  // when the impersonated account changes (the workspace is keyed by account).
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");
  const [tab, setTabState] = useState<Tab>(isTab(tabParam) ? tabParam : "carts");
  const setTab = (next: Tab) => {
    setTabState(next);
    const url = new URL(window.location.href);
    url.searchParams.set("tab", next);
    window.history.replaceState(null, "", url);
  };
  const [carts, setCarts] = useState<CartSummary[] | null>(null);
  const [selectedCartId, setSelectedCartId] = useState<string | null>(null);
  const [cart, setCart] = useState<CartSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [switching, startSwitching] = useTransition();

  const refreshCarts = useCallback(async () => {
    const result = await listCartsAction();
    if (result.ok) {
      setCarts(result.data ?? []);
    } else {
      setError(result.error);
    }
  }, []);

  const refreshCart = useCallback(async (cartId: string) => {
    const result = await getCartAction(cartId);
    if (result.ok) {
      setCart(result.data ?? null);
    } else {
      setError(result.error);
    }
  }, []);

  useEffect(() => {
    void refreshCarts();
  }, [refreshCarts]);

  useEffect(() => {
    if (selectedCartId) {
      void refreshCart(selectedCartId);
    } else {
      setCart(null);
    }
  }, [selectedCartId, refreshCart]);

  const handleCreateCart = async () => {
    const name = window.prompt(
      "Cart name",
      `CSR cart ${new Date().toLocaleDateString()}`,
    );
    if (!name) return;
    const result = await createCartAction(name);
    if (result.ok && result.data) {
      await refreshCarts();
      setSelectedCartId(result.data);
    } else if (!result.ok) {
      setError(result.error);
    }
  };

  const handleDeleteCart = async (cartId: string) => {
    if (!window.confirm("Delete this cart?")) return;
    const result = await deleteCartAction(cartId);
    if (result.ok) {
      if (selectedCartId === cartId) setSelectedCartId(null);
      await refreshCarts();
    } else {
      setError(result.error);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-ink-950">
            Ordering for {impersonation.memberName || impersonation.memberEmail}
          </h1>
          <p className="mt-0.5 text-sm text-ink-500">
            Token expires{" "}
            {new Date(selectedAccount.expires).toLocaleTimeString()} · account
            scope below
          </p>
        </div>
        {accounts.length > 1 ? (
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-ink-500">Account</span>
            <Select
              value={impersonation.selected}
              disabled={switching}
              onChange={(event) => {
                const accountId = event.target.value;
                startSwitching(async () => {
                  await switchImpersonatedAccountAction(accountId);
                });
              }}
            >
              {accounts.map((account) => (
                <option key={account.account_id} value={account.account_id}>
                  {account.account_name}
                </option>
              ))}
            </Select>
          </div>
        ) : (
          <p className="text-sm font-medium text-ink-700">
            {selectedAccount.account_name}
          </p>
        )}
      </div>

      {error ? <ErrorPanel message={error} /> : null}

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <div className="mb-4 flex gap-1 rounded-lg bg-ink-100 p-1">
            {(
              [
                ["carts", "Carts"],
                ["catalog", "Browse catalog"],
                ["orders", "Orders"],
              ] as Array<[Tab, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setTab(key)}
                className={clsx(
                  "flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                  tab === key
                    ? "bg-white text-ink-950 shadow-sm"
                    : "text-ink-500 hover:text-ink-800",
                )}
              >
                {label}
              </button>
            ))}
          </div>

          {tab === "carts" ? (
            <Card>
              <div className="flex items-center justify-between border-b border-ink-100 px-5 py-4">
                <h2 className="text-sm font-semibold text-ink-900">
                  Carts for {selectedAccount.account_name}
                </h2>
                <Button size="sm" onClick={handleCreateCart}>
                  New cart
                </Button>
              </div>
              {carts === null ? (
                <div className="flex justify-center py-12">
                  <Spinner />
                </div>
              ) : carts.length === 0 ? (
                <p className="px-5 py-12 text-center text-sm text-ink-500">
                  No carts yet. Create one to start ordering.
                </p>
              ) : (
                <ul className="divide-y divide-ink-100">
                  {carts.map((item) => (
                    <li
                      key={item.id}
                      className={clsx(
                        "flex cursor-pointer items-center justify-between px-5 py-3.5 transition-colors",
                        selectedCartId === item.id
                          ? "bg-brand-50"
                          : "hover:bg-ink-50",
                      )}
                      onClick={() => setSelectedCartId(item.id)}
                    >
                      <div>
                        <p className="text-sm font-medium text-ink-900">
                          {item.name ?? item.id.slice(0, 8)}
                        </p>
                        <p className="text-xs text-ink-500">
                          {item.total ?? "Empty"} ·{" "}
                          {item.updatedAt
                            ? `updated ${new Date(item.updatedAt).toLocaleString()}`
                            : ""}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={(event) => {
                          event.stopPropagation();
                          void handleDeleteCart(item.id);
                        }}
                      >
                        Delete
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          ) : null}

          {tab === "catalog" ? (
            <CatalogTab
              selectedCartId={selectedCartId}
              onAdded={() => {
                if (selectedCartId) void refreshCart(selectedCartId);
                void refreshCarts();
              }}
              onError={setError}
            />
          ) : null}

          {tab === "orders" ? <OrdersTab /> : null}
        </div>

        <div>
          <CartPanel
            cart={cart}
            hasSelection={Boolean(selectedCartId)}
            onChanged={() => {
              if (selectedCartId) void refreshCart(selectedCartId);
              void refreshCarts();
            }}
            onCheckout={() => setCheckoutOpen(true)}
            onError={setError}
          />
        </div>
      </div>

      {checkoutOpen && cart ? (
        <CheckoutModal
          cart={cart}
          accountName={selectedAccount.account_name}
          onClose={() => setCheckoutOpen(false)}
          onComplete={() => {
            setCheckoutOpen(false);
            setSelectedCartId(null);
            void refreshCarts();
            setTab("orders");
          }}
        />
      ) : null}
    </div>
  );
}
