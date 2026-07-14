"use client";

import { useState, type ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export type AlertVariant = "info" | "success" | "warning" | "error";

export type AlertProps = {
  variant?: AlertVariant;
  title?: string;
  children?: ReactNode;
  dismissible?: boolean;
  onDismiss?: () => void;
  className?: string;
};

const variantConfig: Record<
  AlertVariant,
  { icon: ReactNode; styles: string; iconColor: string }
> = {
  info: {
    icon: <Info size={16} />,
    styles: "bg-sky-50 border-sky-200 text-sky-800",
    iconColor: "text-sky-500",
  },
  success: {
    icon: <CheckCircle2 size={16} />,
    styles: "bg-brand-50 border-brand-200 text-brand-800",
    iconColor: "text-brand-500",
  },
  warning: {
    icon: <AlertTriangle size={16} />,
    styles: "bg-amber-50 border-amber-200 text-amber-800",
    iconColor: "text-amber-500",
  },
  error: {
    icon: <XCircle size={16} />,
    styles: "bg-red-50 border-red-200 text-red-700",
    iconColor: "text-red-500",
  },
};

export function Alert({
  variant = "info",
  title,
  children,
  dismissible = false,
  onDismiss,
  className,
}: AlertProps) {
  const [visible, setVisible] = useState(true);
  const config = variantConfig[variant];

  if (!visible) return null;

  const handleDismiss = () => {
    setVisible(false);
    onDismiss?.();
  };

  return (
    <div
      role="alert"
      className={cn(
        "flex gap-3 rounded-lg border px-4 py-3",
        config.styles,
        className,
      )}
    >
      <span aria-hidden="true" className={cn("mt-0.5 shrink-0", config.iconColor)}>
        {config.icon}
      </span>
      <div className="min-w-0 flex-1 text-sm">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={title ? "mt-0.5" : undefined}>{children}</div>}
      </div>
      {dismissible && (
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss"
          className="shrink-0 self-start opacity-60 transition-opacity hover:opacity-100"
        >
          <X size={16} />
        </button>
      )}
    </div>
  );
}
