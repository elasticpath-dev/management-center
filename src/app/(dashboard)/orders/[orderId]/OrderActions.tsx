"use client";

import { useState, useTransition } from "react";
import {
  cancelOrderAction,
  fulfillOrderAction,
} from "@/lib/actions/orders";
import { Button, ErrorPanel } from "@/components/ui";

export function OrderActions({
  orderId,
  cancellable,
  fulfillable,
}: {
  orderId: string;
  cancellable: boolean;
  fulfillable: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const run = (action: (id: string) => Promise<{ ok: boolean; error?: string }>) => {
    setError(null);
    startTransition(async () => {
      const result = await action(orderId);
      if (!result.ok && result.error) setError(result.error);
    });
  };

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex gap-2">
        <Button
          variant="secondary"
          disabled={!fulfillable || pending}
          onClick={() => run(fulfillOrderAction)}
        >
          Mark fulfilled
        </Button>
        <Button
          variant="danger"
          disabled={!cancellable || pending}
          onClick={() => {
            if (window.confirm("Cancel this order? This cannot be undone.")) {
              run(cancelOrderAction);
            }
          }}
        >
          Cancel order
        </Button>
      </div>
      {error ? <ErrorPanel message={error} /> : null}
    </div>
  );
}
