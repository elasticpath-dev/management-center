"use client";

import { cn } from "@/lib/utils";

export type RadioOption = {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
};

export type RadioGroupProps = {
  name: string;
  options: RadioOption[];
  value?: string;
  onChange?: (value: string) => void;
  label?: string;
  error?: string;
  orientation?: "vertical" | "horizontal";
  className?: string;
};

export function RadioGroup({
  name,
  options,
  value,
  onChange,
  label,
  error,
  orientation = "vertical",
  className,
}: RadioGroupProps) {
  return (
    <fieldset className={cn("flex flex-col gap-2", className)}>
      {label && (
        <legend className="mb-1 text-sm font-medium text-ink-700">{label}</legend>
      )}
      <div
        className={cn(
          "flex gap-3",
          orientation === "vertical" ? "flex-col" : "flex-row flex-wrap",
        )}
      >
        {options.map((option) => (
          <RadioItem
            key={option.value}
            name={name}
            option={option}
            checked={value === option.value}
            onChange={() => onChange?.(option.value)}
          />
        ))}
      </div>
      {error && (
        <p role="alert" className="text-xs text-red-600">
          {error}
        </p>
      )}
    </fieldset>
  );
}

function RadioItem({
  name,
  option,
  checked,
  onChange,
}: {
  name: string;
  option: RadioOption;
  checked: boolean;
  onChange: () => void;
}) {
  const itemId = `${name}-${option.value}`;

  return (
    <label
      htmlFor={itemId}
      className={cn(
        "flex cursor-pointer items-start gap-3",
        option.disabled && "cursor-not-allowed opacity-50",
      )}
    >
      <span className="relative mt-0.5 flex items-center justify-center">
        <input
          type="radio"
          id={itemId}
          name={name}
          value={option.value}
          checked={checked}
          disabled={option.disabled}
          onChange={onChange}
          className={cn(
            "peer h-4 w-4 cursor-pointer appearance-none rounded-full border transition-colors",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-1",
            "checked:border-brand-600",
            "disabled:cursor-not-allowed",
            "border-ink-300 hover:border-ink-400",
          )}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute h-2 w-2 rounded-full bg-brand-600 opacity-0 peer-checked:opacity-100"
        />
      </span>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="text-sm font-medium leading-none text-ink-700">
          {option.label}
        </span>
        {option.description && (
          <span className="text-xs text-ink-500">{option.description}</span>
        )}
      </span>
    </label>
  );
}
