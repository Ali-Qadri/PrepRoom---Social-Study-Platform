import * as React from "react";
import { cn } from "@/lib/utils";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex h-9 w-full bg-elevated border border-white/10 rounded-md px-3 py-2 text-sm text-text-primary placeholder:text-text-muted",
          "focus:outline-none focus:border-accent/50 focus:ring-1 focus:ring-accent/30",
          "disabled:opacity-50 disabled:cursor-not-allowed",
          "transition-colors duration-150",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";

export { Input };
