"use client";

import clsx from "clsx";

export function Price({
  formatted,
  originalFormatted,
  className,
}: {
  formatted?: string;
  originalFormatted?: string;
  className?: string;
}) {
  if (!formatted) return <span className={clsx("text-ink-400", className)}>—</span>;
  return (
    <span className={clsx("inline-flex items-baseline gap-1.5", className)}>
      <span className="font-semibold text-ink-950">{formatted}</span>
      {originalFormatted ? (
        <span className="text-xs text-ink-400 line-through">
          {originalFormatted}
        </span>
      ) : null}
    </span>
  );
}

export function Thumbnail({
  imageHref,
  name,
  className,
}: {
  imageHref?: string;
  name?: string;
  className?: string;
}) {
  if (!imageHref) {
    return (
      <div
        className={clsx(
          "flex items-center justify-center bg-ink-100 text-xs text-ink-400",
          className,
        )}
      >
        No image
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={imageHref}
      alt={name ?? ""}
      className={clsx("object-cover", className)}
    />
  );
}

export function QuantitySelector({
  value,
  onChange,
  min = 1,
  max,
}: {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
}) {
  return (
    <span className="inline-flex items-center rounded-lg border border-ink-200">
      <button
        type="button"
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={value <= min}
        className="px-2.5 py-1.5 text-sm text-ink-700 hover:bg-ink-50 disabled:text-ink-300"
        aria-label="Decrease quantity"
      >
        −
      </button>
      <span className="min-w-8 border-x border-ink-200 px-2 py-1.5 text-center text-sm">
        {value}
      </span>
      <button
        type="button"
        onClick={() => onChange(max ? Math.min(max, value + 1) : value + 1)}
        disabled={max !== undefined && value >= max}
        className="px-2.5 py-1.5 text-sm text-ink-700 hover:bg-ink-50 disabled:text-ink-300"
        aria-label="Increase quantity"
      >
        +
      </button>
    </span>
  );
}
