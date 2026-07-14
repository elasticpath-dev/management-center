"use client";

import { useState, useTransition } from "react";
import { updateQuoteStatusAction } from "@/lib/actions/quotes";
import { Button, ErrorPanel } from "@/components/ui";

export function QuoteActions({
  quoteId,
  status,
}: {
  quoteId: string;
  status?: string;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const setStatus = (next: string) => {
    setError(null);
    startTransition(async () => {
      const result = await updateQuoteStatusAction(quoteId, next);
      if (!result.ok) setError(result.error);
    });
  };

  const current = status?.toLowerCase();
  const isFinal = current === "accepted" || current === "rejected" || current === "expired";

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex gap-2">
        {current !== "active" && !isFinal ? (
          <Button
            variant="secondary"
            disabled={pending}
            onClick={() => setStatus("active")}
          >
            Mark active
          </Button>
        ) : null}
        <Button
          disabled={pending || isFinal}
          onClick={() => setStatus("accepted")}
        >
          Accept
        </Button>
        <Button
          variant="danger"
          disabled={pending || isFinal}
          onClick={() => setStatus("rejected")}
        >
          Reject
        </Button>
      </div>
      {error ? <ErrorPanel message={error} /> : null}
    </div>
  );
}
