"use client";

import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-medium disabled:pointer-events-none disabled:opacity-45",
  {
    variants: {
      variant: {
        default:   "btn-primary",
        secondary: "btn-secondary",
        ghost:     "btn-ghost",
        outline:   "btn-secondary",
        link:      "underline-offset-4 hover:underline",
        destructive: "btn-primary !bg-[var(--color-destructive)] !border-[var(--color-destructive)] !text-[var(--color-on-accent)]",
      },
      size: {
        default: "h-10 px-5",
        sm:      "!min-h-[34px] h-[34px] px-3.5 text-[13px]",
        lg:      "h-12 px-7 text-[15px]",
        icon:    "h-10 w-10 !p-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size:    "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  loading?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, loading = false, style, children, disabled, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";

    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        style={style}
        disabled={asChild ? undefined : disabled || loading}
        aria-busy={loading || undefined}
        {...props}
      >
        {asChild ? children : (
          <>
            {loading && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
            {children}
          </>
        )}
      </Comp>
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
