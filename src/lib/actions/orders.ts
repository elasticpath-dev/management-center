"use server";

import { revalidatePath } from "next/cache";
import { cancelOrder, fulfillOrder } from "../ep/orders";
import { requireContext } from "../session";
import type { ActionResult } from "../types";

export async function cancelOrderAction(
  orderId: string,
): Promise<ActionResult> {
  try {
    const ctx = await requireContext();
    await cancelOrder({ session: ctx.session, store: ctx.store }, orderId);
    revalidatePath(`/orders/${orderId}`);
    revalidatePath("/orders");
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error ? error.message : "Could not cancel the order.",
    };
  }
}

export async function fulfillOrderAction(
  orderId: string,
): Promise<ActionResult> {
  try {
    const ctx = await requireContext();
    await fulfillOrder({ session: ctx.session, store: ctx.store }, orderId);
    revalidatePath(`/orders/${orderId}`);
    revalidatePath("/orders");
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : "Could not mark the order as fulfilled.",
    };
  }
}
