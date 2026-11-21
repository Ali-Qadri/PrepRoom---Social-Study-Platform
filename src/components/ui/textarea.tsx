import * as React from "react";
import { cn } from "@/lib/utils";

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, ...props }, ref) => {
    return (
      <textarea
        className={cn(
          "flex min-h-[80px] w-full bg-elevated border border-white/10 rounded-md px-3 py-2 text-sm text-text-primary placeholder:text-text-muted",
          "focus:outline-none focus:border-accent/50 focus:ring-1 focus:ring-accent/30",
          "disabled:opacity-50 disabled:cursor-not-allowed resize-none",
          "transition-colors duration-150",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Textarea.displayName = "Textarea";

export { Textarea };
