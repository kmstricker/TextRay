/**
 * @file BrutalButton.tsx
 * @description Neobrutalist button component with transform animations,
 * thick borders, and bold styling following the TextRay design system.
 */

import { type ButtonHTMLAttributes, type ReactNode } from "react";
import { cn } from "~/lib/utils";

interface BrutalButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: "primary" | "secondary";
  size?: "default" | "large";
  isLoading?: boolean;
}

/**
 * A Neobrutalist-styled button with transform hover effects and bold styling.
 *
 * @param children - The button content
 * @param variant - The button style variant
 * @param size - The button size
 * @param isLoading - Whether the button is in a loading state
 * @param className - Additional CSS classes
 * @param disabled - Whether the button is disabled
 * @returns JSX.Element The rendered button component
 */
export function BrutalButton({ 
  children, 
  variant = "primary",
  size = "default",
  isLoading = false,
  className,
  disabled,
  ...props 
}: BrutalButtonProps) {
  const baseClasses = [
    "relative",
    "font-[var(--font-sans)]",
    "font-semibold",
    "uppercase",
    "tracking-wide",
    "border-[3px]",
    "border-[var(--color-outline-main)]",
    "transition-transform",
    "duration-100",
    "ease-linear",
    "shadow-[4px_4px_0px_var(--color-outline-main)]",
    "hover:shadow-[0px_0px_0px_var(--color-outline-main)]",
    "hover:translate-x-1",
    "hover:translate-y-1",
    "active:shadow-[0px_0px_0px_var(--color-outline-main)]",
    "active:translate-x-1",
    "active:translate-y-1",
    "disabled:opacity-50",
    "disabled:cursor-not-allowed",
    "disabled:hover:shadow-[4px_4px_0px_var(--color-outline-main)]",
    "disabled:hover:translate-x-0",
    "disabled:hover:translate-y-0"
  ];

  const variantClasses = {
    primary: [
      "bg-[var(--color-accent-primary)]",
      "text-white"
    ],
    secondary: [
      "bg-[var(--color-background-container)]",
      "text-[var(--color-outline-main)]"
    ]
  };

  const sizeClasses = {
    default: ["px-6", "py-3", "text-base"],
    large: ["px-8", "py-4", "text-lg"]
  };

  return (
    <button
      className={cn(
        ...baseClasses,
        ...variantClasses[variant],
        ...sizeClasses[size],
        className
      )}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading ? (
        <span className="flex items-center gap-2">
          <span className="animate-spin">⚡</span>
          PROCESSING...
        </span>
      ) : (
        children
      )}
    </button>
  );
}
