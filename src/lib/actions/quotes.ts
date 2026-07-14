"use server";

import { revalidatePath } from "next/cache";
import { updateQuoteStatus } from "../ep/quotes";
import { requireContext } from "../session";
import type { ActionResult } from "../types";

export async function updateQuoteStatusAction(
  quoteId: string,
  status: string,
): Promise<ActionResult> {
  try {
    const ctx = await requireContext();
    await updateQuoteStatus(
      { session: ctx.session, store: ctx.store },
      quoteId,
      status,
    );
    revalidatePath(`/quotes/${quoteId}`);
    revalidatePath("/quotes");
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : "Could not update the quote status.",
    };
  }
}
