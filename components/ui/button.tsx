"use client";

import * as React from "react";

interface ButtonProps {
  variant?: "default" | "outline" | "ghost";
  className?: string;
  children?: any;
  [key: string]: any;
}

export const Button = React.forwardRef((
  { className = "", variant = "default", children, ...rest }: ButtonProps,
  ref: any,
) => {
    const base =
      "inline-flex items-center justify-center rounded-md px-3 py-2 text-sm font-medium transition-colors disabled:opacity-50 disabled:pointer-events-none";

    const variantClass =
      variant === "outline"
        ? "border border-border bg-transparent"
        : variant === "ghost"
        ? "bg-transparent"
        : "bg-primary text-primary-foreground";

    return (
      <button ref={ref} className={`${base} ${variantClass} ${className}`} {...rest}>
        {children}
      </button>
    );
  },
);

Button.displayName = "Button";

export default Button;
