"use server";

import { getImpersonation, requireContext } from "../session";
import type { EpContext } from "../ep/client";
import {
  addCartCustomDiscount,
  addItemCustomDiscount,
  addProductToCart,
  browseProducts,
  checkoutCartForAccount,
  configureBundle,
  createCart,
  deleteCart,
  getCart,
  getProductDetail,
  listAccountAddresses,
  listCarts,
  listChildProducts,
  removeCartCustomDiscount,
  removeCartItem,
  removeItemCustomDiscount,
  setCustomDiscountsEnabled,
  updateCartItemQuantity,
  type AccountAddress,
  type BundleSelections,
  type CartSummary,
  type CatalogProduct,
  type ProductDetail,
} from "../ep/shop";
import { listOrders, type OrderSummary } from "../ep/orders";
import type { ActionResult } from "../types";

async function impersonatedContext(): Promise<
  EpContext & { accountId: string; memberEmail: string; memberName: string }
> {
  const { session, store } = await requireContext();
  const impersonation = await getImpersonation();
  if (!impersonation) {
    throw new Error("The impersonation session has ended or expired.");
  }
  const account = impersonation.accounts[impersonation.selected];
  return {
    session,
    store,
    accountToken: account.token,
    accountId: account.account_id,
    memberEmail: impersonation.memberEmail,
    memberName: impersonation.memberName,
  };
}

function fail(error: unknown, fallback: string): { ok: false; error: string } {
  return {
    ok: false,
    error: error instanceof Error ? error.message : fallback,
  };
}

export async function listCartsAction(): Promise<ActionResult<CartSummary[]>> {
  try {
    const ctx = await impersonatedContext();
    return { ok: true, data: await listCarts(ctx) };
  } catch (error) {
    return fail(error, "Could not load carts.");
  }
}

export async function getCartAction(
  cartId: string,
): Promise<ActionResult<CartSummary | null>> {
  try {
    const ctx = await impersonatedContext();
    return { ok: true, data: await getCart(ctx, cartId) };
  } catch (error) {
    return fail(error, "Could not load the cart.");
  }
}

export async function createCartAction(
  name: string,
): Promise<ActionResult<string>> {
  try {
    const ctx = await impersonatedContext();
    return { ok: true, data: await createCart(ctx, name) };
  } catch (error) {
    return fail(error, "Could not create the cart.");
  }
}

export async function deleteCartAction(
  cartId: string,
): Promise<ActionResult> {
  try {
    const ctx = await impersonatedContext();
    await deleteCart(ctx, cartId);
    return { ok: true };
  } catch (error) {
    return fail(error, "Could not delete the cart.");
  }
}

export async function addToCartAction(
  cartId: string,
  productId: string,
  quantity: number,
  bundleConfiguration?: BundleSelections,
): Promise<ActionResult> {
  try {
    const ctx = await impersonatedContext();
    await addProductToCart(ctx, cartId, productId, quantity, bundleConfiguration);
    return { ok: true };
  } catch (error) {
    return fail(error, "Could not add the product to the cart.");
  }
}

export async function getProductDetailAction(
  productId: string,
): Promise<ActionResult<ProductDetail | null>> {
  try {
    const ctx = await impersonatedContext();
    return { ok: true, data: await getProductDetail(ctx, productId) };
  } catch (error) {
    return fail(error, "Could not load the product.");
  }
}

export async function listChildProductsAction(
  parentProductId: string,
): Promise<ActionResult<CatalogProduct[]>> {
  try {
    const ctx = await impersonatedContext();
    return { ok: true, data: await listChildProducts(ctx, parentProductId) };
  } catch (error) {
    return fail(error, "Could not load the product's variants.");
  }
}

export async function configureBundleAction(
  productId: string,
  selections: BundleSelections,
): Promise<
  ActionResult<{
    price?: string;
    originalPrice?: string;
    optionPrices: Record<string, { price?: string; originalPrice?: string }>;
  }>
> {
  try {
    const ctx = await impersonatedContext();
    return { ok: true, data: await configureBundle(ctx, productId, selections) };
  } catch (error) {
    return fail(error, "Could not price the bundle configuration.");
  }
}

export async function updateCartItemAction(
  cartId: string,
  itemId: string,
  quantity: number,
): Promise<ActionResult> {
  try {
    const ctx = await impersonatedContext();
    if (quantity <= 0) {
      await removeCartItem(ctx, cartId, itemId);
    } else {
      await updateCartItemQuantity(ctx, cartId, itemId, quantity);
    }
    return { ok: true };
  } catch (error) {
    return fail(error, "Could not update the cart item.");
  }
}

export async function setPriceOverrideAction(
  cartId: string,
  enabled: boolean,
): Promise<ActionResult> {
  try {
    const ctx = await impersonatedContext();
    await setCustomDiscountsEnabled(ctx, cartId, enabled);
    return { ok: true };
  } catch (error) {
    return fail(
      error,
      `Could not ${enabled ? "enable" : "disable"} price override on the cart.`,
    );
  }
}

export async function addCartDiscountAction(
  cartId: string,
  options: { description: string; amountCents: number },
): Promise<ActionResult> {
  try {
    const ctx = await impersonatedContext();
    await addCartCustomDiscount(ctx, cartId, options);
    return { ok: true };
  } catch (error) {
    return fail(error, "Could not add the cart discount.");
  }
}

export async function addItemDiscountAction(
  cartId: string,
  itemId: string,
  options: { description: string; amountCents: number },
): Promise<ActionResult> {
  try {
    const ctx = await impersonatedContext();
    await addItemCustomDiscount(ctx, cartId, itemId, options);
    return { ok: true };
  } catch (error) {
    return fail(error, "Could not add the item discount.");
  }
}

export async function removeCartDiscountAction(
  cartId: string,
  discountId: string,
): Promise<ActionResult> {
  try {
    const ctx = await impersonatedContext();
    await removeCartCustomDiscount(ctx, cartId, discountId);
    return { ok: true };
  } catch (error) {
    return fail(error, "Could not remove the cart discount.");
  }
}

export async function removeItemDiscountAction(
  cartId: string,
  itemId: string,
  discountId: string,
): Promise<ActionResult> {
  try {
    const ctx = await impersonatedContext();
    await removeItemCustomDiscount(ctx, cartId, itemId, discountId);
    return { ok: true };
  } catch (error) {
    return fail(error, "Could not remove the item discount.");
  }
}

export async function browseProductsAction(options: {
  search?: string;
  page?: number;
}): Promise<
  ActionResult<{ products: CatalogProduct[]; totalPages: number }>
> {
  try {
    const ctx = await impersonatedContext();
    return { ok: true, data: await browseProducts(ctx, options) };
  } catch (error) {
    return fail(error, "Could not load catalog products.");
  }
}

export async function listAddressesAction(): Promise<
  ActionResult<AccountAddress[]>
> {
  try {
    const ctx = await impersonatedContext();
    return { ok: true, data: await listAccountAddresses(ctx, ctx.accountId) };
  } catch (error) {
    return fail(error, "Could not load account addresses.");
  }
}

export async function memberOrdersAction(): Promise<
  ActionResult<OrderSummary[]>
> {
  try {
    const ctx = await impersonatedContext();
    // With the account token attached, /v2/orders is scoped to that account.
    const { orders } = await listOrders(ctx, {});
    return { ok: true, data: orders };
  } catch (error) {
    return fail(error, "Could not load the account's orders.");
  }
}

export async function checkoutAction(options: {
  cartId: string;
  address: AccountAddress;
  purchaseOrderNumber?: string;
}): Promise<ActionResult<{ orderId: string }>> {
  try {
    const ctx = await impersonatedContext();
    const result = await checkoutCartForAccount(ctx, {
      cartId: options.cartId,
      accountId: ctx.accountId,
      memberEmail: ctx.memberEmail,
      memberName: ctx.memberName,
      address: options.address,
      purchaseOrderNumber: options.purchaseOrderNumber,
    });
    return { ok: true, data: result };
  } catch (error) {
    return fail(error, "Checkout failed.");
  }
}
