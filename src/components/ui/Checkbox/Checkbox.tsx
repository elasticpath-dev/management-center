import { forwardRef, type InputHTMLAttributes } from "react";
import { Check, Minus } from "lucide-react";
import { cn } from "@/lib/utils";

export type CheckboxProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type"
> & {
  label?: string;
  description?: string;
  error?: string;
  indeterminate?: boolean;
};

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
  (
    { label, description, error, indeterminate, id, disabled, className, ...props },
    ref,
  ) => {
    const checkId =
      id ?? (label ? label.toLowerCase().replace(/\s+/g, "-") : undefined);

    return (
      <div className="flex items-start gap-3">
        <div className="relative mt-0.5 flex items-center justify-center">
          <input
            ref={ref}
            type="checkbox"
            id={checkId}
            disabled={disabled}
            aria-invalid={!!error}
            className={cn(
              "peer h-4 w-4 cursor-pointer appearance-none rounded border",
              "transition-colors duration-150",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-1",
              "checked:border-brand-600 checked:bg-brand-600",
              "disabled:cursor-not-allowed disabled:opacity-50",
              error ? "border-red-400" : "border-ink-300 hover:border-ink-400",
              className,
            )}
            {...props}
          />
          <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-white opacity-0 peer-checked:opacity-100">
            {indeterminate ? (
              <Minus size={10} strokeWidth={3} />
            ) : (
              <Check size={10} strokeWidth={3} />
            )}
          </span>
        </div>

        {(label || description) && (
          <div className="flex min-w-0 flex-col gap-0.5">
            {label && (
              <label
                htmlFor={checkId}
                className={cn(
                  "cursor-pointer text-sm font-medium leading-none",
                  disabled ? "cursor-not-allowed text-ink-400" : "text-ink-700",
                )}
              >
                {label}
              </label>
            )}
            {description && <p className="text-xs text-ink-500">{description}</p>}
            {error && (
              <p role="alert" className="text-xs text-red-600">
                {error}
              </p>
            )}
          </div>
        )}
      </div>
    );
  },
);

Checkbox.displayName = "Checkbox";
