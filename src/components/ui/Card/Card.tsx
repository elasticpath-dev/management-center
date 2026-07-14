import { type HTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export type CardVariant = "default" | "bordered" | "elevated";

export type CardProps = HTMLAttributes<HTMLDivElement> & {
  variant?: CardVariant;
};

const variantStyles: Record<CardVariant, string> = {
  default: "bg-white border border-ink-200 shadow-sm",
  bordered: "bg-white border-2 border-ink-200",
  elevated: "bg-white shadow-md",
};

export function Card({
  variant = "default",
  className,
  children,
  ...props
}: CardProps) {
  return (
    <div className={cn("rounded-xl", variantStyles[variant], className)} {...props}>
      {children}
    </div>
  );
}

export type CardHeaderProps = HTMLAttributes<HTMLDivElement> & {
  // Convenience API used across this console's pages; when `title` is set the
  // header lays itself out, otherwise children render as-is (calibr style).
  title?: string;
  description?: string;
  actions?: ReactNode;
};

export function CardHeader({
  title,
  description,
  actions,
  className,
  children,
  ...props
}: CardHeaderProps) {
  if (title !== undefined) {
    return (
      <div
        className={cn(
          "flex flex-wrap items-start justify-between gap-3 border-b border-ink-100 px-5 py-4",
          className,
        )}
        {...props}
      >
        <div>
          <h2 className="text-sm font-semibold text-ink-900">{title}</h2>
          {description ? (
            <p className="mt-0.5 text-sm text-ink-500">{description}</p>
          ) : null}
        </div>
        {actions}
      </div>
    );
  }
  return (
    <div
      className={cn("border-b border-ink-100 px-5 py-4", className)}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardTitle({
  className,
  children,
  ...props
}: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3 className={cn("text-base font-semibold text-ink-900", className)} {...props}>
      {children}
    </h3>
  );
}

export function CardDescription({
  className,
  children,
  ...props
}: HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p className={cn("mt-0.5 text-sm text-ink-500", className)} {...props}>
      {children}
    </p>
  );
}

export function CardBody({
  className,
  children,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("px-5 py-4", className)} {...props}>
      {children}
    </div>
  );
}

export function CardFooter({
  className,
  children,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "flex items-center gap-3 border-t border-ink-100 px-5 py-4",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}
